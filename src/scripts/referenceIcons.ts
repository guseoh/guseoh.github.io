// Brand icons for "참고 자료" links. Named imports keep the bundle limited to
// these icons; the script is cached once instead of inlined on every article.
import {
  siAstro,
  siDocker,
  siGithub,
  siGradle,
  siMdnwebdocs,
  siMedium,
  siNodedotjs,
  siNpm,
  siOpenjdk,
  siSpring,
  siSpringsecurity,
  siStackoverflow,
  siTistory,
  siTypescript,
  siVelog,
  type SimpleIcon
} from "simple-icons";

export type ReferenceIcon = { path: string; hex: string; slug: string };

const pick = ({ path, hex, slug }: SimpleIcon): ReferenceIcon => ({ path, hex, slug });

export const referenceIconMap: Record<string, ReferenceIcon> = {
  spring: pick(siSpring),
  springSecurity: pick(siSpringsecurity),
  mdn: pick(siMdnwebdocs),
  github: pick(siGithub),
  velog: pick(siVelog),
  tistory: pick(siTistory),
  medium: pick(siMedium),
  openjdk: pick(siOpenjdk),
  docker: pick(siDocker),
  astro: pick(siAstro),
  typescript: pick(siTypescript),
  node: pick(siNodedotjs),
  npm: pick(siNpm),
  gradle: pick(siGradle),
  stackoverflow: pick(siStackoverflow)
};
