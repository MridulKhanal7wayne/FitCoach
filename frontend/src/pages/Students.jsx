
import { useEffect, useState } from "react";
import { Users, Search, Loader2 } from "lucide-react";
import api from "../services/api";
import CoachSidebar from "../components/CoachSidebar";
import { Link } from "react-router-dom";

function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get("/coach/students");
        setStudents(response.data.students || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load students."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, []);

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-white">

      {/* Sidebar */}
      <CoachSidebar />

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-8">

        <div className="space-y-8">

          {/* Page Header */}
          <div>
            <p className="text-sm text-slate-400">
              Dashboard / Students
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              My Students
            </h1>

            <p className="mt-2 text-slate-400">
              Manage and monitor your registered students.
            </p>
          </div>

          {/* Student Count and Search */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-3">
              <Users className="text-blue-400" size={24} />

              <div>
                <p className="text-2xl font-bold">
                  {students.length}
                </p>

                <p className="text-xs text-slate-400">
                  Total students
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3">
              <Search size={18} className="text-slate-400" />

              <input
                type="text"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent text-sm text-white outline-none"
              />
            </div>

          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-3 text-slate-400">
              <Loader2 className="animate-spin" />
              Loading students...
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-400">
              {error}
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredStudents.length === 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">

              <Users
                size={40}
                className="mx-auto text-slate-500"
              />

              <h2 className="mt-4 text-lg font-semibold">
                No students found
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {search
                  ? "Try another search term."
                  : "Create a student account to get started."}
              </p>

            </div>
          )}

          {/* Student Cards */}
          {!loading && !error && filteredStudents.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

              {filteredStudents.map((student) => (
               <Link
  to={`/coach/students/${student.id}`}
  key={student.id}
  className="block rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-blue-500/50"
>

                  <div className="flex items-center gap-4">

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/20 text-lg font-bold text-blue-400">
                      {student.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate font-semibold">
                        {student.name}
                      </h2>

                      <p className="truncate text-sm text-slate-400">
                        {student.email}
                      </p>
                    </div>

                  </div>

                  <div className="mt-6 border-t border-slate-800 pt-4">
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                      Student
                    </span>
                  </div>

                  </Link>
              ))}

            </div>
          )}

        </div>

      </main>

    </div>
  );
}

export default Students;
