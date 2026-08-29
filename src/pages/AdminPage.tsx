import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import ExcelJS from "exceljs";
import { supabase } from "../lib/supabase";

type Attendance = "attending" | "not_attending";

interface RSVPRecord {
  id: string;
  guest_name: string;
  attendance: Attendance;
  created_at: string;
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [guests, setGuests] = useState<RSVPRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState("");

  const loadGuests = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const { data, error: loadError } = await supabase
      .from("rsvps")
      .select("*")
      .order("created_at", { ascending: false });

    if (loadError) {
      setError("Қонақтар тізімін жүктеу мүмкін болмады");
      setGuests([]);
    } else {
      setGuests((data ?? []) as RSVPRecord[]);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });

    const { data: authListener } =
      supabase.auth.onAuthStateChange(
        (_event, currentSession) => {
          setSession(currentSession);
        },
      );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session) {
      void loadGuests();
    } else {
      setGuests([]);
    }
  }, [session, loadGuests]);

  const attendingGuests = useMemo(
    () =>
      guests.filter(
        (guest) => guest.attendance === "attending",
      ),
    [guests],
  );

  const notAttendingGuests = useMemo(
    () =>
      guests.filter(
        (guest) => guest.attendance === "not_attending",
      ),
    [guests],
  );

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      setIsSigningIn(true);
      setError("");

      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        throw loginError;
      }
    } catch {
      setError("Пошта немесе құпиясөз қате");
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleDelete(id: string) {
    const isConfirmed = window.confirm(
      "Бұл жауапты өшіруге сенімдісіз бе?",
    );

    if (!isConfirmed) return;

    const { error: deleteError } = await supabase
      .from("rsvps")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError("Жауапты өшіру мүмкін болмады");
      return;
    }

    setGuests((current) =>
      current.filter((guest) => guest.id !== id),
    );
  }

  async function exportToExcel() {
    const workbook = new ExcelJS.Workbook();

    workbook.creator = "Wedding RSVP";
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet(
      "Қонақтар тізімі",
      {
        views: [{ state: "frozen", ySplit: 4 }],
      },
    );

    worksheet.columns = [
      { key: "number", width: 8 },
      { key: "name", width: 38 },
      { key: "attendance", width: 26 },
      { key: "date", width: 24 },
    ];

    worksheet.mergeCells("A1:D1");

    const titleCell = worksheet.getCell("A1");

    titleCell.value = "РАУАНБЕК & АРУНА";
    titleCell.font = {
      name: "Georgia",
      size: 20,
      bold: true,
      color: { argb: "FFF3EEE5" },
    };
    titleCell.alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    titleCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2D2E30" },
    };

    worksheet.getRow(1).height = 38;

    worksheet.mergeCells("A2:D2");

    const subtitleCell = worksheet.getCell("A2");

    subtitleCell.value =
      `Барлығы: ${guests.length} | ` +
      `Қатысады: ${attendingGuests.length} | ` +
      `Қатыспайды: ${notAttendingGuests.length}`;

    subtitleCell.font = {
      name: "Arial",
      size: 11,
      color: { argb: "FF5A554D" },
    };
    subtitleCell.alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    worksheet.getRow(2).height = 28;
    worksheet.getRow(3).height = 10;

    const headerRow = worksheet.getRow(4);

    headerRow.values = [
      "№",
      "Аты-жөні",
      "Қатысу жауабы",
      "Жауап берілген уақыт",
    ];

    headerRow.height = 30;

    headerRow.eachCell((cell) => {
      cell.font = {
        name: "Arial",
        size: 11,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };

      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4A4B4E" },
      };

      cell.border = {
        top: {
          style: "thin",
          color: { argb: "FFD5CEC2" },
        },
        bottom: {
          style: "thin",
          color: { argb: "FFD5CEC2" },
        },
        left: {
          style: "thin",
          color: { argb: "FFD5CEC2" },
        },
        right: {
          style: "thin",
          color: { argb: "FFD5CEC2" },
        },
      };
    });

    guests.forEach((guest, index) => {
      const row = worksheet.addRow({
        number: index + 1,
        name: guest.guest_name,
        attendance:
          guest.attendance === "attending"
            ? "Қатысады"
            : "Қатыса алмайды",
        date: new Date(guest.created_at),
      });

      row.height = 26;

      row.eachCell((cell, colNumber) => {
        cell.font = {
          name: "Arial",
          size: 11,
          color: { argb: "FF2D2E30" },
        };

        cell.alignment = {
          vertical: "middle",
          horizontal: colNumber === 2 ? "left" : "center",
        };

        cell.border = {
          bottom: {
            style: "hair",
            color: { argb: "FFD8D3CB" },
          },
        };
      });

      row.getCell(4).numFmt = "dd.mm.yyyy hh:mm";

      const attendanceCell = row.getCell(3);

      attendanceCell.font = {
        name: "Arial",
        size: 11,
        bold: true,
        color: {
          argb:
            guest.attendance === "attending"
              ? "FF39705A"
              : "FF9A4F4F",
        },
      };

      if (index % 2 === 1) {
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF7F4EF" },
          };
        });
      }
    });

    worksheet.autoFilter = {
      from: "A4",
      to: `D${Math.max(4, guests.length + 4)}`,
    };

    worksheet.pageSetup = {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    };

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob(
      [new Uint8Array(buffer)],
      {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `qonaqtar-${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#2d2e30] px-6 text-[#f3eee5]">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md border border-white/10 bg-[#292a2c] p-7 sm:p-10"
        >
          <p className="text-center text-xs uppercase tracking-[0.35em] text-[#bdb5a8]">
            Басқару панелі
          </p>

          <h1 className="mt-5 text-center font-serif text-4xl">
            Әкімші
          </h1>

          <label className="mt-10 block text-xs uppercase tracking-[0.2em] text-[#bdb5a8]">
            Электрондық пошта
          </label>

          <input
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
            className="mt-3 w-full border border-white/10 bg-[#242526] px-4 py-4 outline-none focus:border-[#d5cec2]/50"
          />

          <label className="mt-6 block text-xs uppercase tracking-[0.2em] text-[#bdb5a8]">
            Құпиясөз
          </label>

          <input
            type="password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
            className="mt-3 w-full border border-white/10 bg-[#242526] px-4 py-4 outline-none focus:border-[#d5cec2]/50"
          />

          {error && (
            <p className="mt-5 text-sm text-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSigningIn}
            className="mt-8 min-h-14 w-full bg-[#d5cec2] text-xs uppercase tracking-[0.25em] text-[#242526] disabled:opacity-50"
          >
            {isSigningIn ? "Кіру..." : "Кіру"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3eee5] px-4 py-8 text-[#2d2e30] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-6 border-b border-[#2d2e30]/15 pb-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[#817b72]">
              Рауанбек & Аруна
            </p>

            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">
              Қонақтар тізімі
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={exportToExcel}
              disabled={guests.length === 0}
              className="border border-[#2d2e30] bg-[#2d2e30] px-5 py-3 text-xs uppercase tracking-[0.18em] text-white disabled:opacity-40"
            >
              Excel жүктеу
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="border border-[#2d2e30]/20 px-5 py-3 text-xs uppercase tracking-[0.18em]"
            >
              Шығу
            </button>
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Барлық жауап"
            value={guests.length}
          />

          <StatCard
            label="Қатысады"
            value={attendingGuests.length}
            color="text-emerald-700"
          />

          <StatCard
            label="Қатыса алмайды"
            value={notAttendingGuests.length}
            color="text-red-700"
          />
        </section>

        {error && (
          <p className="mt-6 border-l-2 border-red-500 pl-4 text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="mt-8 overflow-hidden border border-[#2d2e30]/15 bg-white/60">
          {isLoading ? (
            <p className="p-10 text-center text-[#817b72]">
              Жүктелуде...
            </p>
          ) : guests.length === 0 ? (
            <p className="p-10 text-center text-[#817b72]">
              Әзірге жауап жоқ
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead className="bg-[#2d2e30] text-[#f3eee5]">
                  <tr>
                    <th className="px-5 py-4 text-xs uppercase tracking-wider">
                      №
                    </th>

                    <th className="px-5 py-4 text-xs uppercase tracking-wider">
                      Аты-жөні
                    </th>

                    <th className="px-5 py-4 text-xs uppercase tracking-wider">
                      Жауабы
                    </th>

                    <th className="px-5 py-4 text-xs uppercase tracking-wider">
                      Уақыты
                    </th>

                    <th className="px-5 py-4" />
                  </tr>
                </thead>

                <tbody>
                  {guests.map((guest, index) => (
                    <tr
                      key={guest.id}
                      className="border-b border-[#2d2e30]/10 last:border-0"
                    >
                      <td className="px-5 py-4 text-sm text-[#817b72]">
                        {index + 1}
                      </td>

                      <td className="px-5 py-4 font-serif text-xl">
                        {guest.guest_name}
                      </td>

                      <td className="px-5 py-4">
                        <AttendanceBadge
                          attendance={guest.attendance}
                        />
                      </td>

                      <td className="px-5 py-4 text-sm text-[#817b72]">
                        {new Intl.DateTimeFormat("kk-KZ", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(
                          new Date(guest.created_at),
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(guest.id)
                          }
                          className="text-xs uppercase tracking-wider text-red-700 transition hover:text-red-900"
                        >
                          Өшіру
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  color = "text-[#2d2e30]",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <article className="border border-[#2d2e30]/15 bg-white/60 p-6">
      <p className="text-xs uppercase tracking-[0.2em] text-[#817b72]">
        {label}
      </p>

      <p className={`mt-4 font-serif text-5xl ${color}`}>
        {value}
      </p>
    </article>
  );
}

function AttendanceBadge({
  attendance,
}: {
  attendance: Attendance;
}) {
  const isAttending = attendance === "attending";

  return (
    <span
      className={`inline-flex px-3 py-2 text-xs font-medium ${
        isAttending
          ? "bg-emerald-100 text-emerald-800"
          : "bg-red-100 text-red-800"
      }`}
    >
      {isAttending
        ? "Қатысады"
        : "Қатыса алмайды"}
    </span>
  );
}