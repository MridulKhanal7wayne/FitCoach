
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Activity,
  Utensils,
  MessageSquare,
  LogOut,
  Dumbbell,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function CoachSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navigation = [
    {
      name: "Overview",
      path: "/coach",
      icon: LayoutDashboard,
      end: true,
    },
    {
      name: "Students",
      path: "/coach/students",
      icon: Users,
    },
    {
      name: "Workouts",
      path: "/coach/workouts",
      icon: Activity,
    },
    {
      name: "Nutrition",
      path: "/coach/nutrition",
      icon: Utensils,
    },
    {
      name: "Feedback",
      path: "/coach/feedback",
      icon: MessageSquare,
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-slate-800 bg-slate-900 p-5 text-white">

      {/* Logo */}
      <div className="mb-10 flex items-center gap-3">
        <div className="rounded-xl bg-blue-600 p-2">
          <Dumbbell size={24} />
        </div>

        <div>
          <h1 className="text-xl font-bold">FitCoach</h1>
          <p className="text-xs text-slate-400">
            Training Management
          </p>
        </div>
      </div>

      {/* Navigation */}
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Main Menu
      </p>

      <nav className="flex-1 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* Coach Profile */}
      <div className="border-t border-slate-800 pt-5">
        <div className="mb-4">
          <p className="text-sm font-semibold text-white">
            {user?.name || "Coach"}
          </p>

          <p className="text-xs text-slate-400">
            Coach Account
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>
    </aside>
  );
}

export default CoachSidebar;
