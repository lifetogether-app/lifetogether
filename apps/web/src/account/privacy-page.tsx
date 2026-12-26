import { PageTitle } from "@/components/page-title"

/** Readable by anyone, because Google links to it from the sign-in screen. */
export function PrivacyPage() {
  return (
    <div className="max-w-160 leading-relaxed [&_h2]:mt-9 [&_h2]:heading-section [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <PageTitle>Privacy</PageTitle>
      <p>
        LifeTogether helps you read the Bible with family and friends. This page
        says what it keeps about you, and who can see it.
      </p>

      <h2>What we keep</h2>
      <ul>
        <li>
          Your name, email address and photo, which Google gives us when you
          sign in. We never see your Google password.
        </li>
        <li>
          Your plans, the days you've finished, the notes you write and the
          invite links you make.
        </li>
        <li>
          For each time you sign in: when it was, your IP address and the kind
          of browser you used. This helps to keep accounts safe.
        </li>
      </ul>
      <p>
        We use cookies only to sign you in. There are no ads, and nothing tracks
        you on other sites.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>People reading a plan with you can see your name.</li>
        <li>
          A note is private unless you share it. Others on the same plan can
          read the notes you share.
        </li>
        <li>Anyone with your invite link will be able to see your name.</li>
        <li>Developers of LifeTogether have access to what is stored.</li>
      </ul>
      <p>We don't sell your information.</p>

      <h2>Companies we rely on</h2>
      <ul>
        <li>Google signs you in and serves your photo.</li>
        <li>
          Vercel and Railway run the app. Railway stores the information above.
        </li>
        <li>The Bible text comes from Crossway's ESV API.</li>
      </ul>

      <h2>Deleting your information</h2>
      <p>
        You can delete a note yourself at any time. To have your account and
        everything with it deleted, or to ask what we keep about you, write to{" "}
        <a
          href="mailto:hello@lifetogetherapp.com"
          className="text-navy underline underline-offset-4"
        >
          hello@lifetogetherapp.com
        </a>
        . Copies in our backups go a little later, as the backups expire.
      </p>

      <p className="text-muted-foreground">Last updated 26 December 2026</p>
    </div>
  )
}
