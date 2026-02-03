import { ofetch } from "ofetch"

const customFetch = ofetch.create({
  baseURL: process.env["SERVER_BASE_URL"]!
})
export default customFetch