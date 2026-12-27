import {
  CalendarDays,
  Sun,
  CloudSun,
  Moon,
} from "lucide-react";

function DashboardHeader({ userName = "Student" }) {
  const currentHour = new Date().getHours();

  let greeting = "Good Evening";
  let Icon = Moon;

  if (currentHour < 12) {
    greeting = "Good Morning";
    Icon = Sun;
  } else if (currentHour < 17) {
    greeting = "Good Afternoon";
    Icon = CloudSun;
  }

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-5 text-white shadow-lg shadow-cyan-950/20 transition-colors duration-200 sm:p-6">
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-teal-400/20 blur-3xl" />

      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

        {/* Left */}

        <div>

          <div className="mb-3 flex items-center gap-2">

            <Icon size={28} />

            <h1 className="text-xl font-bold sm:text-3xl">
              {greeting}, {userName} 👋
            </h1>

          </div>

          <p className="max-w-xl text-blue-100">

            Welcome back! Stay focused, complete your exams on time,
            and keep improving your performance every day.

          </p>

        </div>

        {/* Right */}

        <div className="rounded-2xl bg-white/10 px-5 py-4 backdrop-blur-sm">

          <div className="flex items-center gap-2">

            <CalendarDays size={20} />

            <span className="font-medium">
              Today
            </span>

          </div>

          <p className="mt-2 text-sm text-blue-100">
            {today}
          </p>

        </div>

      </div>

    </section>
  );
}

export default DashboardHeader;