
import CoachSidebar from "../components/CoachSidebar";

function CoachDashboard() {
  return (
    <div className="flex min-h-screen bg-slate-950 text-white">

      {/* Sidebar */}
      <CoachSidebar />

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-8">

        {/* Header */}
        <header className="mb-10">
          <p className="text-sm text-slate-400">
            Dashboard / Overview
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Coach Dashboard
          </h1>

          <p className="mt-2 text-slate-400">
            Monitor your students' fitness and training progress.
          </p>
        </header>

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Total Students</p>
            <h2 className="mt-3 text-3xl font-bold">--</h2>
            <p className="mt-2 text-xs text-slate-500">
              Registered students
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Workouts</p>
            <h2 className="mt-3 text-3xl font-bold">--</h2>
            <p className="mt-2 text-xs text-slate-500">
              Training records
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Meals Logged</p>
            <h2 className="mt-3 text-3xl font-bold">--</h2>
            <p className="mt-2 text-xs text-slate-500">
              Nutrition records
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Feedback</p>
            <h2 className="mt-3 text-3xl font-bold">--</h2>
            <p className="mt-2 text-xs text-slate-500">
              Feedback records
            </p>
          </div>

        </section>

        {/* Welcome Section */}
        <section className="mt-10 rounded-xl border border-slate-800 bg-slate-900 p-8">
          <h2 className="text-xl font-semibold">
            Welcome to FitCoach
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
            Manage your students, monitor their workouts,
            review their nutrition, and provide feedback
            to help them achieve their fitness goals.
          </p>
        </section>

      </main>
    </div>
  );
}

export default CoachDashboard;
