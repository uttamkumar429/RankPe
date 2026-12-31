const crypto = require("crypto");
const path = require("path");
const ExcelJS = require("exceljs");
const JSZip = require("jszip");
const cloudinary = require("../config/cloudinary");

const hasCloudinaryConfig = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const uploadBufferToCloudinary = (buffer, hash) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "rankpe/di-charts",
        public_id: `di_${hash.slice(0, 16)}`,
        overwrite: false,
        unique_filename: false,
        resource_type: "image",
      },
      (err, result) => {
        if (err) return reject(err);
        return resolve(result?.secure_url || "");
      }
    );
    stream.end(buffer);
  });

const normalizeZipPath = (baseDir, relTarget) => {
  const joined = path.posix.normalize(path.posix.join(baseDir, relTarget));
  return joined.replace(/^\/+/, "");
};

// Extract row-anchored embedded images from xl/drawings/drawing*.xml -> Map<1BasedRow, Buffer[]>
const extractEmbeddedRowImages = async (zip) => {
  const rowBuffers = new Map();
  const drawingFiles = Object.keys(zip.files).filter((f) =>
    /^xl\/drawings\/drawing\d+\.xml$/i.test(f)
  );
  if (drawingFiles.length === 0) return rowBuffers;

  for (const drawingPath of drawingFiles) {
    const drawingXml = await zip.file(drawingPath).async("string");
    const relsPath = drawingPath.replace(
      /^(xl\/drawings\/)([^/]+)$/i,
      "$1_rels/$2.rels"
    );
    const relMap = new Map();
    if (zip.file(relsPath)) {
      const relsXml = await zip.file(relsPath).async("string");
      const relRegex = /<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/gi;
      let rm;
      while ((rm = relRegex.exec(relsXml)) !== null) {
        relMap.set(rm[1], normalizeZipPath("xl/drawings", rm[2]));
      }
    }

    const anchorRegex = /<(?:xdr:)?(?:twoCellAnchor|oneCellAnchor)\b[^>]*>([\s\S]*?)<\/(?:xdr:)?(?:twoCellAnchor|oneCellAnchor)>/gi;
    let am;
    while ((am = anchorRegex.exec(drawingXml)) !== null) {
      const block = am[1];
      const rowMatch = block.match(/<(?:xdr:)?from>[\s\S]*?<(?:xdr:)?row>(\d+)<\/(?:xdr:)?row>/i);
      const embedMatch = block.match(/r:embed="([^"]+)"/i);
      if (!rowMatch || !embedMatch) continue;

      const oneBasedRow = parseInt(rowMatch[1], 10) + 1;
      const mediaPath = relMap.get(embedMatch[1]);
      if (!mediaPath || !zip.file(mediaPath)) continue;
      if (!/\.(png|jpe?g|webp|gif)$/i.test(mediaPath)) continue;

      const imgBuf = await zip.file(mediaPath).async("nodebuffer");
      if (!rowBuffers.has(oneBasedRow)) rowBuffers.set(oneBasedRow, []);
      rowBuffers.get(oneBasedRow).push(imgBuf);
    }
  }

  return rowBuffers;
};

// Strip drawings/charts/chartsheets from an .xlsx ZIP buffer so ExcelJS never crashes on `anchors`
const stripDrawingsFromXlsx = async (zip) => {
  const removeRegex = /^xl\/(drawings|charts|chartsheets)\//i;
  for (const name of Object.keys(zip.files)) {
    if (removeRegex.test(name)) {
      zip.remove(name);
    }
  }

  const sheetXmls = Object.keys(zip.files).filter((f) =>
    /^xl\/worksheets\/sheet\d+\.xml$/i.test(f)
  );
  for (const sPath of sheetXmls) {
    let xml = await zip.file(sPath).async("string");
    xml = xml
      .replace(/<drawing\b[^>]*\/>/gi, "")
      .replace(/<drawing\b[^>]*>[\s\S]*?<\/drawing>/gi, "")
      .replace(/<legacyDrawing\b[^>]*\/>/gi, "");
    zip.file(sPath, xml);
  }

  const relFiles = Object.keys(zip.files).filter((f) => /\.rels$/i.test(f));
  for (const rPath of relFiles) {
    let xml = await zip.file(rPath).async("string");
    xml = xml.replace(
      /<Relationship\b[^>]*Type="[^"]*\/(?:drawing|chart|chartsheet)"[^>]*\/>/gi,
      ""
    );
    zip.file(rPath, xml);
  }

  if (zip.file("[Content_Types].xml")) {
    let ct = await zip.file("[Content_Types].xml").async("string");
    ct = ct.replace(
      /<Override\b[^>]*PartName="\/xl\/(?:drawings|charts|chartsheets)\/[^"]*"[^>]*\/>/gi,
      ""
    );
    zip.file("[Content_Types].xml", ct);
  }

  return zip.generateAsync({ type: "nodebuffer" });
};

const loadWorkbookSafely = async (buffer) => {
  const rowImages = new Map();
  let hasDrawingsOrCharts = false;
  let zip = null;

  try {
    zip = await JSZip.loadAsync(buffer);
    hasDrawingsOrCharts = Object.keys(zip.files).some((f) =>
      /^xl\/(drawings|charts|chartsheets)\//i.test(f)
    );
  } catch {
    // Not a standard zip — let ExcelJS report the real error
  }

  let cleanBuffer = buffer;
  if (zip && hasDrawingsOrCharts) {
    try {
      const rawRowBuffers = await extractEmbeddedRowImages(zip);
      if (rawRowBuffers.size > 0 && hasCloudinaryConfig()) {
        const hashToUrl = new Map();
        for (const [rowNum, buffers] of rawRowBuffers.entries()) {
          const urls = [];
          for (const buf of buffers) {
            const hash = crypto.createHash("md5").update(buf).digest("hex");
            let url = hashToUrl.get(hash);
            if (!url) {
              url = await uploadBufferToCloudinary(buf, hash);
              if (url) hashToUrl.set(hash, url);
            }
            if (url) urls.push(url);
          }
          if (urls.length > 0) rowImages.set(rowNum, urls);
        }
      }
    } catch (imgErr) {
      console.warn("[safeExcelLoader] Embedded image extraction warning:", imgErr.message);
    }

    cleanBuffer = await stripDrawingsFromXlsx(zip);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(cleanBuffer);
  return { workbook, rowImages };
};

const prependRowImages = (text = "", urls = []) => {
  if (!Array.isArray(urls) || urls.length === 0) return text;
  const existing = String(text || "");
  const missing = urls.filter((u) => u && !existing.includes(u));
  if (missing.length === 0) return existing;
  const prefix = missing.map((u) => `![DI Chart](${u})`).join("\n");
  return existing ? `${prefix}\n${existing}` : prefix;
};

module.exports = {
  loadWorkbookSafely,
  prependRowImages,
};
