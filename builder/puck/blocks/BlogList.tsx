import type { ComponentConfig } from "@puckeditor/core";
import { usePosts } from "@/components/PostsContext";
import { formatPostDate, postPath } from "@/lib/post-types";
import { backgroundField, columnsField } from "../fields";
import { Section, SectionHeading, gridCols, isDark, type Bg } from "../section";

export type BlogListProps = { heading: string; intro: string; columns: number; limit: number; background: Bg };

function BlogListView({ heading, intro, columns, limit, background }: BlogListProps) {
  const posts = usePosts().slice(0, limit > 0 ? limit : undefined);
  const dark = isDark(background);
  return (
    <Section bg={background} id="blog">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      {posts.length === 0 ? (
        <p className="text-center opacity-70">No posts yet. Posts you publish will appear here.</p>
      ) : (
        <div className={`grid gap-6 ${gridCols[columns] ?? gridCols[3]}`}>
          {posts.map((p) => (
            <a key={p.slug} href={postPath(p.slug)} className={`group flex flex-col overflow-hidden rounded-lg border ${dark ? "border-white/15 bg-white/5" : "border-border bg-card text-card-foreground"} transition-shadow hover:shadow-md`}>
              {p.featuredImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.featuredImage} alt="" className="aspect-[16/9] w-full object-cover" />
              ) : (
                <div className="aspect-[16/9] w-full bg-secondary" />
              )}
              <div className="flex flex-1 flex-col gap-2 p-5">
                {formatPostDate(p.date) && <span className="text-sm opacity-70">{formatPostDate(p.date)}</span>}
                <h3 className="text-xl font-bold group-hover:underline">{p.title}</h3>
                {p.excerpt && <p className="line-clamp-3 opacity-80">{p.excerpt}</p>}
                <span className="mt-auto pt-2 font-semibold text-primary">Read more →</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </Section>
  );
}

export const BlogList: ComponentConfig<BlogListProps> = {
  label: "Blog posts list",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: columnsField([1, 2, 3]),
    limit: { type: "number", label: "How many posts to show (0 = all)", min: 0 },
    background: backgroundField,
  },
  defaultProps: { heading: "Latest from our blog", intro: "", columns: 3, limit: 0, background: "white" },
  render: (props) => <BlogListView {...props} />,
};
