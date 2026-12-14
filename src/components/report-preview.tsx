import { SITE_NAME } from "@/lib/site";

// What the buyer gets, drawn rather than screenshotted: the real cover layout
// and a page of placeholder bars, so nobody's data is ever shown.
export function ReportPreview({ title }: { title: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-card-border bg-card p-6 text-center">
      <p className="text-base font-semibold">Le rapport que tu gardes</p>
      <p className="mt-1 text-sm text-muted">Un vrai document PDF, mis en page, à relire quand tu veux.</p>
      <div aria-hidden="true" className="mt-5 flex items-end justify-center">
        <div className="flex h-48 w-36 -rotate-3 flex-col rounded-md border border-slate-200 bg-white p-3 text-left shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/profilia-logo.svg" alt="" width={438} height={114} className="h-auto w-14" />
          <div className="my-auto">
            <div className="h-1 w-6 rounded-full bg-primary" />
            <p className="mt-2 text-[7px] font-semibold uppercase tracking-widest text-slate-400">Rapport personnel</p>
            <p className="mt-1 text-[11px] font-semibold leading-tight text-slate-900">{title}</p>
          </div>
          <div className="h-7 rounded border border-slate-200" />
        </div>
        <div className="-ml-3 flex h-48 w-36 rotate-3 flex-col gap-2 rounded-md border border-slate-200 bg-white p-3 shadow-lg">
          <div className="flex items-center justify-between border-b-2 border-primary pb-1">
            <span className="text-[8px] font-semibold text-slate-900">{SITE_NAME}</span>
            <span className="h-1 w-8 rounded-full bg-slate-200" />
          </div>
          {[82, 64, 71, 45, 58, 36].map((w) => (
            <div key={w} className="blur-[1.5px]">
              <div className="h-1 w-10 rounded-full bg-slate-300" />
              <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-primary" style={{ width: `${w}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
