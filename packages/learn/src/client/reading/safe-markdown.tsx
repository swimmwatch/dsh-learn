import {
  MarkdownDelegateProvider,
  type MarkdownLabels,
  MarkdownText,
} from '@deepseek-ai/dsh-client-ui-primitives/client'

const inertLinkStyle = `
.dsh-learn-safe-markdown a:not([href]) {
  color: inherit;
  font-weight: inherit;
  text-decoration: none;
}
.dsh-learn-safe-markdown a:not([href]) > svg[aria-hidden] {
  display: none;
}
`

function restrictNavigation(root: HTMLDivElement | null) {
  if (root === null) return
  // The delegate scopes out host file actions but does not filter other navigation schemes.
  // Strip those destinations at commit, before the document becomes available for interaction.
  for (const link of root.querySelectorAll('a[href]')) {
    if (!link.matches('[href^="http:" i], [href^="https:" i]')) link.removeAttribute('href')
  }
}

/**
 * @param props - Stored Markdown and localized native renderer labels.
 * @param props.text - Untrusted Markdown source.
 * @param props.labels - Localized document and code labels.
 * @returns Native Markdown with inert HTML, HTTP(S) links and no automatic media loads.
 */
export function SafeMarkdown({ text, labels }: { text: string; labels: MarkdownLabels }) {
  // The native renderer has no image opt-out. Break the image opener before parsing, including
  // reference images. The word joiner is invisible in literal text; labels can remain links.
  const source = text.replaceAll('![', '!\u2060[')

  // Reapply at commit whenever the native document is rendered, not just on the initial mount.
  return (
    <div
      ref={(element) => {
        restrictNavigation(element)
      }}
      className="dsh-learn-safe-markdown"
    >
      <style>{inertLinkStyle}</style>
      <MarkdownDelegateProvider>
        <MarkdownText text={source} labels={labels} omitHtml={false} />
      </MarkdownDelegateProvider>
    </div>
  )
}
