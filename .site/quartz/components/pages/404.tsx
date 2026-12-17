import { siteBasePath } from "../../util/basePath"
import { MENU } from "../../../scripts/sections"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

const NotFound: QuartzComponent = ({ cfg, ctx }: QuartzComponentProps) => {
  const url = new URL(`https://${cfg.baseUrl ?? "example.com"}`)
  const baseDir = ctx.argv.serve ? `${siteBasePath(ctx.argv)}/` : url.pathname

  return (
    <article class="popover-hint">
      <p class="lede">The address may have changed. Search for it, or start from one of the sections.</p>
      <div class="cards">
        {Object.values(MENU).map((m) => (
          <a href={baseDir + encodeURI(m.href)}>
            <b>{m.name}</b>
          </a>
        ))}
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `
          // old links sometimes have capital letters: try the address in small letters
          (function () {
            var low = location.pathname.toLowerCase().replace(/(\\/index)?\\.html$/, "")
            if (low !== location.pathname) fetch(low, { method: "HEAD" }).then(function (r) { if (r.ok) location.replace(low + location.search + location.hash) })
          })()
          `,
        }}
      />
    </article>
  )
}

export default (() => NotFound) satisfies QuartzComponentConstructor
