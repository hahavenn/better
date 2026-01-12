import COOKIE from "~~/shared/constants/cookie"

export default defineEventHandler({
  async onRequest(event) {
    /** @todo add util for check auth */
  },
  async handler(event) {
    const cookie = getCookie(event, COOKIE.ACCESS_JWT);
    console.log("cookie", cookie);
  }
})