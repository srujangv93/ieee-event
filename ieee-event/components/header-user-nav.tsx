import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { UserMenuClient } from "@/components/user-menu-client";
import { LogInIcon } from "@/components/icons";

export async function HeaderUserNav() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2.5">
        <Link
          href="/leaderboard"
          className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-white sm:inline-flex"
        >
          Standings
        </Link>
        <Link href="/login" className="btn-primary !px-3.5 !py-2 !text-sm">
          <LogInIcon className="h-4 w-4" />
          <span>Log in</span>
        </Link>
      </div>
    );
  }

  return (
    <UserMenuClient
      fullName={user.fullName}
      email={user.email}
      role={user.role}
    />
  );
}
