import process from "node:process";
import { ofetch } from "ofetch";

const customFetch = ofetch.create({
  baseURL: process.env["SERVER_BASE_URL"] as string,
});
export default customFetch;
