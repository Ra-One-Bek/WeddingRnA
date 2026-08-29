import { useState, type FormEvent } from "react";
import Ornament from "./Ornament";
import { supabase } from "../lib/supabase";

type Attendance = "attending" | "not_attending";

interface FormData {
  guestName: string;
  attendance: Attendance | "";
}

const attendanceOptions: {
  value: Attendance;
  label: string;
  description: string;
}[] = [
  {
    value: "attending",
    label: "Қатысамын",
    description: "Қуаныштарыңызға ортақ боламын",
  },
  {
    value: "not_attending",
    label: "Қатыса алмаймын",
    description: "Өкінішке қарай, келе алмаймын",
  },
];

export default function RSVP() {
  const [formData, setFormData] = useState<FormData>({
    guestName: "",
    attendance: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const guestName = formData.guestName.trim();

    if (!guestName) {
      setError("Аты-жөніңізді енгізіңіз");
      return;
    }

    if (!formData.attendance) {
      setError("Қатысу жауабын таңдаңыз");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      const { error: submitError } = await supabase
        .from("rsvps")
        .insert({
          guest_name: guestName,
          attendance: formData.attendance,
        });

      if (submitError) {
        throw submitError;
      }

      setIsSubmitted(true);
    } catch (submitError) {
      console.error(submitError);

      setError(
        "Жауапты жіберу мүмкін болмады. Қайтадан көріңіз.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setFormData({
      guestName: "",
      attendance: "",
    });

    setError("");
    setIsSubmitted(false);
  }

  return (
    <section
      id="rsvp"
      className="relative overflow-hidden bg-[#2d2e30] px-6 py-24 text-[#f3eee5] sm:py-32"
    >
      <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.02] blur-3xl" />

      <div className="absolute bottom-0 left-5 top-0 w-px bg-white/[0.04] sm:left-10" />
      <div className="absolute bottom-0 right-5 top-0 w-px bg-white/[0.04] sm:right-10" />

      <div className="relative z-10 mx-auto max-w-2xl">
        <div className="text-center">

          <Ornament className="my-9 text-[#d5cec2]" />

          <h2 className="text-xs uppercase tracking-[0.4em] text-[#bdb5a8]">
            Қатысуыңызды растаңыз
          </h2>

          <p className="mx-auto mt-6 max-w-lg font-light leading-7 text-[#bdb7ad]">
            Жауабыңызды алдын ала қалдырсаңыз, біз қонақтарды дұрыс
            қарсы алуға дайындала аламыз.
          </p>
        </div>

        <div className="mt-12 border border-white/10 bg-[#292a2c]/80 p-6 backdrop-blur-sm sm:p-10">
          {isSubmitted ? (
            <div
              className="py-8 text-center"
              role="status"
              aria-live="polite"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#d5cec2]/40">
                <span className="text-2xl text-[#d5cec2]">✓</span>
              </div>

              <h3 className="mt-7 font-serif text-3xl">
                Жауабыңыз қабылданды
              </h3>

              <p className="mt-5 leading-7 text-[#bdb7ad]">
                Рақмет,{" "}
                <span className="text-[#f3eee5]">
                  {formData.guestName.trim()}
                </span>
                !
              </p>

              <p className="mt-2 text-sm text-[#9f988d]">
                {formData.attendance === "attending"
                  ? "Сізді қуанышпен күтеміз!"
                  : "Ақ тілегіңіз үшін рақмет!"}
              </p>

              <button
                type="button"
                onClick={handleReset}
                className="mt-9 border-b border-[#d5cec2]/30 pb-1 text-xs uppercase tracking-[0.2em] text-[#bdb5a8] transition hover:border-[#d5cec2] hover:text-[#f3eee5]"
              >
                Жауапты өзгерту
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <label
                htmlFor="guestName"
                className="text-xs uppercase tracking-[0.25em] text-[#bdb5a8]"
              >
                Аты-жөніңіз
              </label>

              <input
                id="guestName"
                name="guestName"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={formData.guestName}
                onChange={(event) => {
                  setFormData((current) => ({
                    ...current,
                    guestName: event.target.value,
                  }));
                  setError("");
                }}
                placeholder="Аты-жөніңізді жазыңыз"
                className="mt-4 w-full border border-white/10 bg-[#242526] px-5 py-4 text-[#f3eee5] outline-none transition placeholder:text-[#77736d] focus:border-[#d5cec2]/50"
              />

              <fieldset className="mt-8">
                <legend className="text-xs uppercase tracking-[0.25em] text-[#bdb5a8]">
                  Жауабыңыз
                </legend>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {attendanceOptions.map((option) => {
                    const isSelected =
                      formData.attendance === option.value;

                    return (
                      <label
                        key={option.value}
                        className={`cursor-pointer border p-5 transition duration-300 ${
                          isSelected
                            ? "border-[#d5cec2]/70 bg-[#d5cec2]/10"
                            : "border-white/10 bg-[#242526] hover:border-white/25"
                        }`}
                      >
                        <input
                          type="radio"
                          name="attendance"
                          value={option.value}
                          checked={isSelected}
                          onChange={() => {
                            setFormData((current) => ({
                              ...current,
                              attendance: option.value,
                            }));
                            setError("");
                          }}
                          className="sr-only"
                        />

                        <span className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? "border-[#d5cec2]"
                                : "border-[#77736d]"
                            }`}
                          >
                            {isSelected && (
                              <span className="h-2 w-2 rounded-full bg-[#d5cec2]" />
                            )}
                          </span>

                          <span className="font-serif text-xl">
                            {option.label}
                          </span>
                        </span>

                        <span className="mt-3 block pl-8 text-sm leading-6 text-[#918c84]">
                          {option.description}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {error && (
                <p
                  role="alert"
                  className="mt-5 border-l-2 border-red-300/60 pl-4 text-sm text-red-200"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-8 min-h-14 w-full border border-[#d5cec2]/50 bg-[#d5cec2] px-6 text-xs uppercase tracking-[0.25em] text-[#242526] transition duration-300 hover:bg-[#f3eee5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Жіберілуде..." : "Жауапты жіберу"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}