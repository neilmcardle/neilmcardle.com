import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import dark from "../../_dark/dark.module.css";
import { share } from "../../shared-metadata";
import Shell from "../Shell";
import { CONTROLS } from "../controls";
import styles from "../controls.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const viewport: Viewport = { themeColor: "#0d0d0c" };

export function generateStaticParams() {
  return CONTROLS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const control = CONTROLS.find((item) => item.slug === slug);
  if (!control) return {};
  const title = `${control.title} · Neil McArdle`;
  const description = `${control.line}. A physical control you can play with.`;
  return {
    title,
    description,
    ...share({ title, description, path: `/tactile-ui/${slug}` }),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const index = CONTROLS.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  const control = CONTROLS[index];
  const next = CONTROLS[(index + 1) % CONTROLS.length];

  return (
    <Shell
      title={control.title}
      back={{ href: "/tactile-ui", label: "Tactile UI" }}
    >
      <div className={styles.stage}>
        <iframe
          src={`/labs/${control.lab}/index.html`}
          title={`${control.title}, live control`}
          allow="autoplay"
        />
      </div>
      <Link
        href={`/tactile-ui/${next.slug}`}
        className={`${dark.more} ${styles.next}`}
      >
        {next.title}
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 8h9.5M8.5 4l4 4-4 4" />
        </svg>
      </Link>
      {control.breakdown ? (
        <figure className={styles.breakdown}>
          <video
            src={control.breakdown.film}
            poster={control.breakdown.poster}
            controls
            playsInline
            preload="none"
            aria-label={`How ${control.title} is built`}
          />
          <figcaption>How it is built</figcaption>
        </figure>
      ) : null}
    </Shell>
  );
}
