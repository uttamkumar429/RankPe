import TestStatusBadge from "./TestStatusBadge";
import TestActionMenu from "./TestActionMenu";

function TestRow({
  test,
  onView,
  onEdit,
  onPublish,
  onDelete,
}) {
  return (
    <tr className="border-b hover:bg-slate-50">

      <td className="px-6 py-4 font-medium">
        {test.title}
      </td>

      <td className="px-6 py-4">
        {test.targetExam ? (
          <span className="inline-flex rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-200">
            {test.targetExam}
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </td>

      <td className="px-6 py-4">
        {test.subject}
      </td>

      <td className="px-6 py-4 text-center">
        {test.totalQuestions}
      </td>

      <td className="px-6 py-4 text-center">
        {test.totalMarks}
      </td>

      <td className="px-6 py-4 text-center">
        {test.duration} min
      </td>

      <td className="px-6 py-4 text-center">
        <TestStatusBadge
          status={test.status}
        />
      </td>

      <td className="px-6 py-4">

        <TestActionMenu
          test={test}
          onView={onView}
          onEdit={onEdit}
          onPublish={onPublish}
          onDelete={onDelete}
        />

      </td>

    </tr>
  );
}

export default TestRow;