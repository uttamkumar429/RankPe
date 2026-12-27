import api from "./api";

const adminPYQService = {
  getPYQs: async (params = {}) => {
    return api.get("/admin/pyq", { params });
  },

  bulkImportPYQ: async (formData) => {
    return api.post("/admin/pyq/bulk/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  createPYQ: async (formData) => {
    return api.post("/admin/pyq", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  updatePYQ: async (id, formData) => {
    return api.put(`/admin/pyq/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  deletePYQ: async (id) => {
    return api.delete(`/admin/pyq/${id}`);
  },
};

export default adminPYQService;
