import { customType } from "drizzle-orm/pg-core";

const __toDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Invalid timestamp: ${value}`);
  }

  return date;
};

export default customType<{
  data: string;
  driverData: Date | string;
}>({
  dataType: () => "timestamp(3) with time zone",
  fromDriver: (value) =>
    (typeof value === "string" ? __toDate(value) : value).toISOString(),
  toDriver: __toDate,
});
