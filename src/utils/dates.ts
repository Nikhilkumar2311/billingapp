const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const iso = (date: Date) => date.toISOString();

export const getReportRanges = () => {
  const now = new Date();
  const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;

  return {
    day: {
      start: iso(startOfDay(now)),
      end: iso(now)
    },
    month: {
      start: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
      end: iso(now)
    },
    quarter: {
      start: iso(new Date(now.getFullYear(), quarterStartMonth, 1)),
      end: iso(now)
    },
    year: {
      start: iso(new Date(now.getFullYear(), 0, 1)),
      end: iso(now)
    }
  };
};

export const displayDateTime = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
