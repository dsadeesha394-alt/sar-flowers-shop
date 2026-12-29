import { handleActions, type Env } from "../../server/src/worker";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleActions(request, env);
