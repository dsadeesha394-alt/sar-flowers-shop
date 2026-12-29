import { handleMedia, type Env } from "../../../server/src/worker";

// Photo keys contain one slash, e.g. /api/media/products/3-1735689600000
export const onRequest: PagesFunction<Env> = ({ params, env }) => {
  const parts = Array.isArray(params.path) ? params.path : [params.path];
  return handleMedia(parts.join("/"), env);
};
