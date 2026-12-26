import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">Circuit Quest</h1>
      <p>Log in with the account you received from the organisers.</p>
      <Link href="/login" className="inline-block rounded bg-blue-700 px-4 py-2 text-white">
        Participant login
      </Link>
    </main>
  );
}
