import {
  ArrowDown,
  ArrowRight,
  Clock3,
  LockKeyhole,
  UsersRound,
} from "lucide-react";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { Footer } from "@/features/landing/components/Footer";
import { NavBar } from "@/features/landing/components/NavBar";
import { BusinessInquiryDialog } from "@/features/settings/components/BusinessInquiryDialog";

const staff = [
  { name: "Ada Okafor", card: "Apcard 6+", pending: false },
  { name: "Tunde Bello", card: "Apcard 6", pending: false },
  { name: "Zara Musa", card: "Apcard 6", pending: true },
  { name: "David Cole", card: "Apcard 6+", pending: false },
];

const features = [
  {
    title: "Staff management",
    description:
      "Assign a card to each employee. See who has an active card and whose card is still pending.",
    Icon: UsersRound,
  },
  {
    title: "Attendance tracking",
    description:
      "Add tap-to-check-in attendance so staff can record their arrival with the card they already carry.",
    Icon: Clock3,
  },
  {
    title: "Access control",
    description:
      "Add entry permissions for restricted spaces and manage which team members can enter.",
    Icon: LockKeyhole,
  },
];

const rolloutSteps = [
  {
    title: "Choose your setup",
    description:
      "Select your cards and decide whether to add attendance tracking, access control, or both.",
  },
  {
    title: "Connect your staff",
    description:
      "Add employees to your workspace and assign each person their NFC card.",
  },
  {
    title: "Hand out the cards",
    description:
      "Your team can start using their staff IDs and tapping at the check-in points or entrances you’ve enabled.",
  },
];

function StaffDashboardPreview() {
  return (
    <figure
      aria-label="Example Abio business dashboard"
      className="relative isolate min-w-0 before:absolute before:-inset-[5%_-3%] before:-z-10 before:rotate-[-11deg] before:rounded-[50%] before:border before:border-dashed before:border-[#50453a] dark:before:border-[#50453a]"
    >
      <div className="overflow-hidden rounded-lg border-2 border-[#17120e] bg-[#fffaf1] text-[#231b16] shadow-[7px_7px_0_#9c7129]">
        <div className="flex items-center gap-[5px] border-b border-[#cbbfae] bg-[#eae1d3] px-3 py-[9px]">
          <span className="h-[7px] w-[7px] rounded-full bg-[#bdac95]" />
          <span className="h-[7px] w-[7px] rounded-full bg-[#bdac95]" />
          <span className="h-[7px] w-[7px] rounded-full bg-[#bdac95]" />
          <span className="mx-auto w-[61%] rounded bg-[#fffaf1] text-center font-mono text-[10px] leading-[1.65] text-[#63584a]">
            abio.site / business
          </span>
        </div>
        <div className="p-3.5 sm:p-5 lg:p-7">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-lg font-bold tracking-[-0.045em] sm:text-xl">
              Workspace overview
            </strong>
            <span className="rounded-full bg-[#ffd55d] px-[7px] py-[5px] text-[11px] font-bold">
              AO
            </span>
          </div>
          <dl className="my-[17px] grid grid-cols-3 gap-[7px]">
            {[
              ["Total staff", "128"],
              ["Active cards", "120"],
              ["Pending", "8"],
            ].map(([label, count], index) => (
              <div
                key={label}
                className={`border p-[7px] sm:p-[10px] ${
                  index === 0
                    ? "border-[#d8b153] bg-[#ffe6a0]"
                    : "border-[#d6cbbb] bg-[#fffdf7]"
                }`}
              >
                <dt className="text-[9px] text-[#605448] sm:text-[11px]">{label}</dt>
                <dd className="text-xl font-bold leading-[1.2] tracking-[-0.06em] sm:text-[26px]">
                  {count}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mb-[7px] flex items-center justify-between gap-2 text-[11px] sm:text-[13px]">
            <b id="staff-directory">Staff directory</b>
            <small className="text-[#665b50]">4 of 128 staff</small>
          </div>
          <table
            aria-labelledby="staff-directory"
            className="w-full border-collapse text-left text-[10px] sm:text-xs"
          >
            <thead>
              <tr className="bg-[#f0eade] text-[9px] text-[#63584b] sm:text-[10px]">
                <th scope="col" className="border-b border-[#e4dbcd] px-[5px] py-2">Name</th>
                <th scope="col" className="border-b border-[#e4dbcd] px-[5px] py-2">Card type</th>
                <th scope="col" className="border-b border-[#e4dbcd] px-[5px] py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((person) => (
                <tr key={person.name}>
                  <td className="border-b border-[#e4dbcd] px-[5px] py-2 font-semibold">{person.name}</td>
                  <td className="border-b border-[#e4dbcd] px-[5px] py-2">{person.card}</td>
                  <td className="border-b border-[#e4dbcd] px-[5px] py-2">
                    <span
                      className={`inline-block whitespace-nowrap rounded-[20px] px-[7px] py-0.5 text-[9px] sm:text-[10px] ${
                        person.pending
                          ? "bg-[#ffecb8] text-[#755004]"
                          : "bg-[#dcefdc] text-[#245936]"
                      }`}
                    >
                      ● {person.pending ? "Pending" : "Active"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </figure>
  );
}

function BusinessCard({ plus = false }: { plus?: boolean }) {
  return (
    <div
      className={`flex aspect-[3.4/2.2] w-[196px] max-w-[75%] flex-col justify-between rounded-[10px] p-[15px] shadow-[4px_12px_17px_#20150f45] ${
        plus
          ? "rotate-[7deg] text-[#ffd55d]"
          : "-rotate-[8deg] text-[#fff7e8]"
      }`}
      style={{
        background: plus
          ? "repeating-radial-gradient(ellipse at 115% 125%, transparent 0 10px, #ffd55d45 11px, transparent 12px), linear-gradient(120deg, #3b3028, #16110e)"
          : "repeating-radial-gradient(ellipse at 115% 125%, transparent 0 10px, #ffffff35 11px, transparent 12px), linear-gradient(120deg, #f23230, #a51517)",
      }}
      aria-hidden="true"
    >
      <b className="text-[25px] leading-none tracking-[-1.8px]">Abio</b>
      <small className="text-[10px] font-bold tracking-[0.12em]">
        APCARD 6{plus ? "+" : ""}
      </small>
    </div>
  );
}

export function BusinessLandingPage() {
  const { data: user } = useCurrentUser();
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const openContactDialog = () => setContactDialogOpen(true);

  return (
    <div className="min-h-screen scroll-smooth bg-[#fff9ed] font-sans text-[#211913] dark:bg-[#1c1612] dark:text-[#f5eee4]">
      <a
        href="#main"
        className="fixed left-4 top-[-8rem] z-[60] bg-[#f20d12] px-5 py-3 font-bold text-white focus:top-4 focus:outline-2 focus:outline-offset-2 focus:outline-current"
      >
        Skip to content
      </a>

      <NavBar onBusinessContact={openContactDialog} />

      <main id="main" className="pt-[100px] md:pt-[110px]">
        <section
          id="top"
          aria-labelledby="business-headline"
          className="mx-auto grid w-[calc(100%-2rem)] items-center gap-11 py-[54px] md:w-[90%] lg:grid-cols-2 lg:gap-[6%] lg:py-[clamp(72px,8vw,130px)]"
        >
          <div>
            <p className="mb-4 inline-flex items-center gap-[9px] text-xs font-bold uppercase tracking-[0.12em] text-[#992023] before:h-0.5 before:w-[23px] before:bg-current dark:text-[#ffd55d]">
              Abio for Business
            </p>
            <h1
              id="business-headline"
              className="font-satoshi text-[#5d2d2b] text-[clamp(48px,8vw,93px)] font-black leading-[0.97] tracking-[-0.068em] dark:text-[#f5eee4] lg:text-[clamp(48px,5.45vw,93px)]"
            >
              Your team.
              <br />
              <span className="relative inline-block after:ml-auto after:mt-2 after:block after:h-[5px] after:w-[47%] after:rotate-[-3deg] after:rounded-[50%] after:bg-[#ffd55d] after:content-['']">
                One tap away.
              </span>
            </h1>
            <p className="my-[23px] max-w-[48ch] text-base text-[#64564b] sm:text-lg lg:my-[23px_27px] lg:text-xl dark:text-[#cec3b5]">
              Give every employee an NFC identity card. Add attendance tracking
              for check-ins and access control for the spaces your team uses.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openContactDialog}
                className="inline-flex min-h-11 items-center justify-center gap-3 bg-[#f20d12] px-5 py-2.5 text-[15px] font-bold text-[#fff8e8] shadow-[3px_3px_0_#080604] hover:bg-[#ce1115]"
              >
                Contact us <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#how"
                className="inline-flex min-h-11 items-center justify-center gap-3 border border-[#d7cbb9] px-5 py-2.5 text-[15px] font-bold hover:bg-[#fffdf8] dark:border-[#50453a] dark:hover:bg-[#261f19]"
              >
                See how it works <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <StaffDashboardPreview />
        </section>

        <section
          id="features"
          className="mx-auto w-[calc(100%-2rem)] border-t border-[#d7cbb9] py-[clamp(48px,6vw,88px)] md:w-[90%] dark:border-[#50453a]"
        >
          <p className="mb-4 inline-flex items-center gap-[9px] text-xs font-bold uppercase tracking-[0.12em] text-[#992023] before:h-0.5 before:w-[23px] before:bg-current dark:text-[#ffd55d]">
            Features
          </p>
          <h2 className="font-satoshi mb-7 text-[clamp(33px,4vw,57px)] font-bold leading-[1.04] tracking-[-0.06em] text-[#5d2d2b] dark:text-[#f5eee4]">
            Manage the working day.
          </h2>
          <div className="grid gap-[18px] md:grid-cols-3">
            {features.map(({ title, description, Icon }) => (
              <article
                key={title}
                className="border border-[#d7cbb9] bg-[#fffdf8] p-[clamp(19px,2vw,29px)] dark:border-[#50453a] dark:bg-[#261f19]"
              >
                <div className="mb-5 grid h-[42px] w-[42px] place-items-center bg-[#ffd55d] text-[#17120e] md:mb-[25px]">
                  <Icon className="h-[23px] w-[23px]" strokeWidth={1.7} aria-hidden="true" />
                </div>
                <h3 className="font-satoshi mb-2.5 text-xl font-bold tracking-[-0.045em] text-[#5d2d2b] dark:text-[#f5eee4] sm:text-2xl">
                  {title}
                </h3>
                <p className="text-[#64564b] dark:text-[#cec3b5]">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="products"
          className="mx-auto w-[calc(100%-2rem)] border-t border-[#d7cbb9] py-[clamp(48px,6vw,88px)] md:w-[90%] dark:border-[#50453a]"
        >
          <p className="mb-4 inline-flex items-center gap-[9px] text-xs font-bold uppercase tracking-[0.12em] text-[#992023] before:h-0.5 before:w-[23px] before:bg-current dark:text-[#ffd55d]">
            Enterprise NFC cards
          </p>
          <h2 className="font-satoshi mb-7 text-[clamp(33px,4vw,57px)] font-bold leading-[1.04] tracking-[-0.06em] text-[#5d2d2b] dark:text-[#f5eee4]">
            Choose a card for your team.
          </h2>
          <div className="grid gap-[18px] md:grid-cols-2">
            <article className="border border-[#d7cbb9] bg-[#fffdf8] p-[clamp(19px,2vw,29px)] dark:border-[#50453a] dark:bg-[#261f19]">
              <div className="mb-6 grid h-[185px] place-items-center overflow-hidden bg-[#e7d8bf]">
                <BusinessCard />
              </div>
              <h3 className="font-satoshi mb-2.5 text-2xl font-bold tracking-[-0.045em] text-[#5d2d2b] dark:text-[#f5eee4]">Apcard 6</h3>
              <p className="text-[#64564b] dark:text-[#cec3b5]">
                For everyday staff. Give each employee an NFC identity card
                connected to their staff record.
              </p>
            </article>
            <article className="border border-[#d7cbb9] bg-[#fffdf8] p-[clamp(19px,2vw,29px)] dark:border-[#50453a] dark:bg-[#261f19]">
              <div className="mb-6 grid h-[185px] place-items-center overflow-hidden bg-[#edce72]">
                <BusinessCard plus />
              </div>
              <h3 className="font-satoshi mb-2.5 text-2xl font-bold tracking-[-0.045em] text-[#5d2d2b] dark:text-[#f5eee4]">Apcard 6+</h3>
              <p className="text-[#64564b] dark:text-[#cec3b5]">
                For larger teams or staff who need access to restricted spaces.
                Plan your rollout around each department’s entry requirements.
              </p>
            </article>
          </div>
        </section>

        <section
          id="how"
          className="mx-auto w-[calc(100%-2rem)] border-t border-[#d7cbb9] py-[clamp(48px,6vw,88px)] md:w-[90%] dark:border-[#50453a]"
        >
          <p className="mb-4 inline-flex items-center gap-[9px] text-xs font-bold uppercase tracking-[0.12em] text-[#992023] before:h-0.5 before:w-[23px] before:bg-current dark:text-[#ffd55d]">
            How it works
          </p>
          <h2 className="font-satoshi mb-7 text-[clamp(33px,4vw,57px)] font-bold leading-[1.04] tracking-[-0.06em] text-[#5d2d2b] dark:text-[#f5eee4]">
            From setup to first tap.
          </h2>
          <ol className="grid list-none gap-[18px] p-0 md:grid-cols-3">
            {rolloutSteps.map(({ title, description }, index) => (
              <li
                key={title}
                className="border-t border-[#d7cbb9] pt-4 dark:border-[#50453a]"
              >
                <span className="mb-5 block font-mono text-[15px] font-bold leading-none text-[#992023] dark:text-[#ffd55d]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="font-satoshi mb-2.5 text-2xl font-bold tracking-[-0.045em] text-[#5d2d2b] dark:text-[#f5eee4]">{title}</h3>
                <p className="text-[#64564b] dark:text-[#cec3b5]">{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="contact" className="bg-[#ffd55d] py-[50px] text-[#17120e]">
          <div className="mx-auto flex w-[calc(100%-2rem)] flex-col items-start justify-between gap-5 md:w-[90%] md:flex-row md:items-center">
            <div>
              <h2 className="font-satoshi mb-2 text-[clamp(33px,4vw,57px)] font-bold leading-[1.04] tracking-[-0.06em] text-[#5d2d2b]">
                Ready to equip your team?
              </h2>
              <p>Tell us how many people need cards and where they need access.</p>
            </div>
            <button
              type="button"
              onClick={openContactDialog}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-3 bg-[#f20d12] px-5 py-2.5 text-[15px] font-bold text-[#fff8e8] shadow-[3px_3px_0_#080604] hover:bg-[#ce1115]"
            >
              Contact us <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <Footer onContactUs={openContactDialog} />
      <BusinessInquiryDialog
        user={user}
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
      />
    </div>
  );
}