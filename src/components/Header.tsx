import { client } from "@/sanity/lib/client";
import HeaderNav from "./HeaderNav";

export default async function Header() {
  const { categories, videoCount } = await client.fetch(`{
    "categories": *[_type == "category"] | order(order asc, _createdAt asc) { _id, title },
    "videoCount": count(*[_type == "featuredVideo"])
  }`);

  return <HeaderNav categories={categories} videoCount={videoCount} />;
}
