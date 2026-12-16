/**
 * Builds the vault's Dataview tables for the website, so nobody has to refresh them in Obsidian.
 *
 * It understands the part of Dataview this vault uses:
 *   TABLE [WITHOUT ID] column [AS "Name"], ...
 *   FROM "Folder"
 *   WHERE ...            and, or, =, !=, <, >, <=, >=, +, -, brackets
 *   SORT field [ASC|DESC], ...
 *   LIMIT n
 * with the functions in FUNCTIONS below. Anything else throws an error that names the problem.
 */
import path from "node:path"

export type VaultPage = { src: string; data: Record<string, any> }
type Link = { kind: "link"; path: string; sub: string; label: string }
type Day = { kind: "day"; time: number }
type Span = { kind: "span"; n: number; unit: string }
type Value = null | boolean | number | string | Link | Day | Span | Value[]
type Scope = { row: VaultPage; here: VaultPage }
type Expr = (s: Scope) => Value

const is = <K extends string>(v: Value, kind: K): v is Extract<Value, { kind: K }> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && v.kind === kind
const nameOf = (src: string) => path.posix.basename(src, ".md")
const MONTHS =
  "January February March April May June July August September October November December".split(" ")

function formatDay(d: Day, format: string) {
  const t = new Date(d.time)
  const two = (n: number) => String(n).padStart(2, "0")
  const parts: Record<string, string> = {
    yyyy: String(t.getUTCFullYear()),
    MMMM: MONTHS[t.getUTCMonth()],
    MM: two(t.getUTCMonth() + 1),
    dd: two(t.getUTCDate()),
  }
  return format.replace(/yyyy|MMMM|MM|dd/g, (k) => parts[k])
}

/** A date used as text reads YYYY-MM-DD, so a launch with no time yet still works in every table. */
const text = (v: Value): string => {
  if (v === null) return "\\-"
  if (is(v, "day")) return formatDay(v, "yyyy-MM-dd")
  if (is(v, "link")) return v.label
  if (Array.isArray(v)) return v.map(text).join(", ")
  return String(v)
}
const truthy = (v: Value) =>
  !(v === null || v === false || v === 0 || v === "" || (Array.isArray(v) && !v.length))

const rank = (v: Value) =>
  v === null
    ? 0
    : typeof v === "number"
      ? 1
      : typeof v === "string"
        ? 2
        : is(v, "day")
          ? 3
          : is(v, "link")
            ? 4
            : Array.isArray(v)
              ? 5
              : 6
function compare(a: Value, b: Value): number {
  if (is(a, "day") && typeof b === "string") a = text(a)
  if (is(b, "day") && typeof a === "string") b = text(b)
  if (rank(a) !== rank(b)) return rank(a) - rank(b)
  if (is(a, "day") && is(b, "day")) return a.time - b.time
  if (is(a, "link") && is(b, "link"))
    return a.path.localeCompare(b.path) || a.sub.localeCompare(b.sub)
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const c = compare(a[i], b[i])
      if (c) return c
    }
    return a.length - b.length
  }
  if (typeof a === "string" && typeof b === "string") return a.localeCompare(b)
  return Number(a) - Number(b)
}
const contains = (hay: Value, needle: Value): boolean =>
  Array.isArray(hay)
    ? hay.some((x) => contains(x, needle))
    : typeof hay === "string" && typeof needle === "string"
      ? hay.includes(needle)
      : hay !== null && compare(hay, needle) === 0

const FUNCTIONS: Record<string, (...args: Value[]) => Value> = {
  contains,
  startswith: (s, start) => s !== null && text(s).startsWith(text(start)),
  regexreplace: (s, pattern, to) =>
    s === null ? null : text(s).replace(new RegExp(text(pattern), "g"), text(to)),
  dateformat: (d, format) => {
    if (!is(d, "day")) throw new Error("dateformat() needs a date")
    return formatDay(d, text(format))
  },
}

function add(a: Value, b: Value, sign: 1 | -1): Value {
  if (is(a, "day") && is(b, "span")) {
    const t = new Date(a.time)
    const n = b.n * sign
    if (b.unit === "day") t.setUTCDate(t.getUTCDate() + n)
    else if (b.unit === "week") t.setUTCDate(t.getUTCDate() + 7 * n)
    else {
      // the end of a short month stays in that month: March 31 minus a month is February 28
      const date = t.getUTCDate()
      t.setUTCDate(1)
      t.setUTCMonth(t.getUTCMonth() + n * (b.unit === "year" ? 12 : 1))
      t.setUTCDate(
        Math.min(date, new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate()),
      )
    }
    return { kind: "day", time: +t }
  }
  if (typeof a === "number" && typeof b === "number") return a + sign * b
  if (sign === 1) return text(a) + text(b)
  throw new Error("only dates and numbers can be subtracted")
}

export function createTables(pages: VaultPage[], now = new Date()) {
  const today: Day = {
    kind: "day",
    time: Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  }

  // ---------- links ----------
  const byName = new Map<string, string>()
  const byPath = new Map<string, string>()
  for (const { src } of pages) {
    const bare = src.replace(/\.md$/, "")
    byPath.set(bare.toLowerCase(), bare)
    const name = nameOf(src).toLowerCase()
    const other = byName.get(name)
    if (!other || bare.split("/").length < other.split("/").length) byName.set(name, bare)
  }
  function link(inner: string): Link {
    const [target, ...label] = inner.replace(/\\\|/g, "|").split("|")
    const [page, ...sub] = target.split("#")
    const bare = page.trim().replace(/\.md$/, "")
    const found = byPath.get(bare.toLowerCase()) ?? byName.get(bare.toLowerCase()) ?? bare
    const anchor = sub.join("#").trim()
    return {
      kind: "link",
      path: found,
      sub: anchor,
      label: label.join("|").trim() || [nameOf(found), anchor].filter(Boolean).join(" > "),
    }
  }

  // ---------- page properties ----------
  function read(v: any): Value {
    if (v === undefined || v === null) return null
    if (Array.isArray(v)) {
      // an unquoted [[Page]] reaches us as a list inside a list
      if (v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 && typeof v[0][0] === "string")
        return link(v[0][0])
      return v.map(read)
    }
    if (typeof v === "number" || typeof v === "boolean") return v
    const s = String(v).trim()
    const l = s.match(/^\[\[([^\]]+)\]\]$/)
    if (l) return link(l[1])
    if (/^\d{4}-\d\d-\d\d$/.test(s)) {
      const time = Date.parse(s + "T00:00:00Z")
      if (!isNaN(time)) return { kind: "day", time }
    }
    return s
  }
  const fields = new Map<VaultPage, Map<string, Value>>()
  function field(p: VaultPage, name: string): Value {
    let all = fields.get(p)
    if (!all)
      fields.set(
        p,
        (all = new Map(Object.entries(p.data ?? {}).map(([k, v]) => [k.toLowerCase(), read(v)]))),
      )
    return all.get(name.toLowerCase()) ?? null
  }

  // ---------- reading a query ----------
  function parse(query: string) {
    const token =
      /\s+|(\[\[[^\]]*\]\])|"((?:[^"\\]|\\.)*)"|(\d+)|([A-Za-z_][\w.-]*)|(!=|<=|>=|[=<>+\-(),])/y
    type Token = {
      type: "link" | "string" | "number" | "word" | "op"
      text: string
      start: number
      end: number
    }
    const tokens: Token[] = []
    while (token.lastIndex < query.length) {
      const start = token.lastIndex
      const m = token.exec(query)
      if (!m) throw new Error(`can't read "${query.slice(start, start + 20).trim()}"`)
      const type =
        m[1] !== undefined
          ? "link"
          : m[2] !== undefined
            ? "string"
            : m[3]
              ? "number"
              : m[4]
                ? "word"
                : m[5]
                  ? "op"
                  : null
      if (type)
        tokens.push({ type, text: type === "string" ? m[2] : m[0], start, end: token.lastIndex })
    }
    let i = 0
    const at = (...words: string[]) =>
      words.every(
        (w, k) => tokens[i + k]?.type === "word" && tokens[i + k].text.toLowerCase() === w,
      )
    const op = (o: string) => tokens[i]?.type === "op" && tokens[i].text === o
    const takeWord = (...words: string[]) => at(...words) && ((i += words.length), true)
    const takeOp = (o: string) => op(o) && (i++, true)
    const need = (type: Token["type"], what: string) => {
      if (tokens[i]?.type !== type)
        throw new Error(`expected ${what}, found "${tokens[i]?.text ?? "the end"}"`)
      return tokens[i++].text
    }
    const close = () => {
      if (!takeOp(")")) throw new Error("a bracket is not closed")
    }

    function value(): Expr {
      const t = tokens[i++]
      if (!t) throw new Error("the query ends too early")
      if (t.type === "string") {
        const s = t.text.replace(/\\(["\\])/g, "$1")
        return () => s
      }
      if (t.type === "number") return () => Number(t.text)
      if (t.type === "link") {
        const inner = t.text.slice(2, -2).trim()
        return (s) => (inner === "" ? link(s.here.src) : link(inner))
      }
      if (t.type === "op" && t.text === "(") {
        const e = or()
        close()
        return e
      }
      if (t.type !== "word") throw new Error(`did not expect "${t.text}"`)
      const name = t.text.toLowerCase()
      if (takeOp("(")) {
        if (name === "date") {
          if (!takeWord("today")) throw new Error("only date(today) is supported")
          close()
          return () => today
        }
        if (name === "dur") {
          const n = Number(need("number", "a number"))
          const unit = need("word", "a unit such as days").toLowerCase().replace(/s$/, "")
          if (!["day", "week", "month", "year"].includes(unit))
            throw new Error(`dur() does not know "${unit}"`)
          close()
          return () => ({ kind: "span", n, unit })
        }
        const fn = Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : undefined
        if (!fn) throw new Error(`the function ${t.text}() is not supported`)
        const args: Expr[] = []
        if (!op(")"))
          do args.push(or())
          while (takeOp(","))
        close()
        return (s) => fn(...args.map((a) => a(s)))
      }
      if (name === "file.link") return (s) => link(s.row.src)
      if (name === "file.name") return (s) => nameOf(s.row.src)
      if (name.includes(".")) throw new Error(`the field ${t.text} is not supported`)
      return (s) => field(s.row, name)
    }
    function sum(): Expr {
      let a = value()
      while (op("+") || op("-")) {
        const sign = tokens[i++].text === "+" ? 1 : -1
        const [l, r] = [a, value()]
        a = (s) => add(l(s), r(s), sign)
      }
      return a
    }
    function comparison(): Expr {
      const a = sum()
      const t = tokens[i]
      if (t?.type !== "op" || !["=", "!=", "<", ">", "<=", ">="].includes(t.text)) return a
      i++
      const b = sum()
      return (s) => {
        const c = compare(a(s), b(s))
        return { "=": c === 0, "!=": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[
          t.text
        ]!
      }
    }
    function and(): Expr {
      let a = comparison()
      while (takeWord("and")) {
        const [l, r] = [a, comparison()]
        a = (s) => truthy(l(s)) && truthy(r(s))
      }
      return a
    }
    function or(): Expr {
      let a = and()
      while (takeWord("or")) {
        const [l, r] = [a, and()]
        a = (s) => truthy(l(s)) || truthy(r(s))
      }
      return a
    }

    if (!takeWord("table")) throw new Error("only TABLE queries are supported")
    const withId = !takeWord("without", "id")
    const columns: { name: string; get: Expr }[] = []
    if (!at("from"))
      do {
        const start = tokens[i]?.start ?? 0
        const get = or()
        const name = query.slice(start, tokens[i - 1].end)
        columns.push({
          name: takeWord("as") ? need("string", "a column name in quotes") : name,
          get,
        })
      } while (takeOp(","))
    if (!takeWord("from")) throw new Error(`expected FROM, found "${tokens[i]?.text ?? "the end"}"`)
    const folder = need("string", "a folder in quotes").replace(/\/$/, "")
    let where: Expr = () => true
    const sorts: { get: Expr; sign: number }[] = []
    let limit = Infinity
    while (i < tokens.length) {
      if (takeWord("where")) {
        const [l, r] = [where, or()]
        where = (s) => truthy(l(s)) && truthy(r(s))
      } else if (takeWord("sort"))
        do {
          const get = or()
          sorts.push({
            get,
            sign:
              takeWord("desc") || takeWord("descending")
                ? -1
                : (takeWord("asc") || takeWord("ascending"), 1),
          })
        } while (takeOp(","))
      else if (takeWord("limit")) limit = Number(need("number", "a number"))
      else throw new Error(`"${tokens[i].text}" is not supported here`)
    }
    return { withId, columns, folder, where, sorts, limit }
  }

  // ---------- drawing a table ----------
  const escape = (s: string) =>
    s
      .replace(/\r?\n/g, " ")
      .replace(/(?<!\\)\|/g, "\\|")
      .trim()
  const cell = (v: Value): string => {
    if (is(v, "link")) return `[[${v.path}${v.sub ? "#" + v.sub : ""}\\|${escape(v.label)}]]`
    if (is(v, "day")) return formatDay(v, "MMMM dd, yyyy")
    if (Array.isArray(v))
      return v.length ? `<ul>${v.map((x) => `<li>${cell(x)}</li>`).join("")}</ul>` : "\\-"
    return escape(text(v))
  }
  /** Pages with the same sort value are listed by name. */
  const ordered = [...pages].sort((a, b) => nameOf(a.src).localeCompare(nameOf(b.src)))

  return function table(query: string, here: VaultPage) {
    const q = parse(query)
    const rows = ordered
      .filter((p) => p.src.startsWith(q.folder + "/"))
      .map((row) => ({ row, here }))
      .filter((s) => truthy(q.where(s)))
      .sort((a, b) => {
        for (const { get, sign } of q.sorts) {
          const c = compare(get(a), get(b))
          if (c) return c * sign
        }
        return 0
      })
      .slice(0, q.limit)
    const columns = q.withId
      ? [{ name: "File", get: (s: Scope) => link(s.row.src) as Value }, ...q.columns]
      : q.columns
    const line = (cells: string[]) => `| ${cells.join(" | ")} |`
    return [
      line(columns.map((c) => escape(c.name))),
      line(columns.map(() => "---")),
      ...rows.map((s) => line(columns.map((c) => cell(c.get(s))))),
    ].join("\n")
  }
}
