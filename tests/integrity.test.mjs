// Facts that live in more than one file and drift apart unnoticed: version, license, links, environment variables.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).flatMap((f) => (f.isFile() ? [join(f.parentPath, f.name)] : []))

describe('repository', () => {
  it('has one version in package.json, the lockfile and the newest changelog entry', () => {
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages[''].version).toBe(pkg.version)
    expect(/^## \[(\d+\.\d+\.\d+)\]/m.exec(read('CHANGELOG.md'))[1]).toBe(pkg.version)
  })

  it('states the same license everywhere', () => {
    expect(read('LICENSE')).toMatch(/All Rights Reserved/)
    expect(pkg.license).toBe('SEE LICENSE IN LICENSE')
    expect(lock.packages[''].license).toBe(pkg.license)
    expect(read('README.md')).toContain('badge/license-proprietary')
  })

  it('links only to files that exist', () => {
    for (const doc of ['README.md', 'CONTRIBUTING.md', 'CONTRIBUTORS.md', 'SECURITY.md']) {
      const targets = [...read(doc).matchAll(/\]\(([^)#\s]+)|(?:src|href)="([^"#]+)"/g)].map((m) => m[1] ?? m[2])
      for (const target of targets) if (!/^(https?|mailto):/.test(target)) expect(existsSync(target), `${doc}: ${target}`).toBe(true)
    }
  })

  it('serves every page and image that search engines and link previews are told about', () => {
    const site = 'https://inboxbubble.vercel.app/'
    const paths = [...(read('index.html') + read('public/sitemap.xml') + read('public/robots.txt')).matchAll(/https:\/\/inboxbubble\.vercel\.app\/([^"<\s]*)/g)].map((m) => m[1])
    expect(paths.length).toBeGreaterThan(4)
    for (const path of paths) expect(existsSync(path ? join('public', path) : 'index.html'), site + path).toBe(true)
    const png = readFileSync('public/og.png')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]) // as declared in og:image:width / height
  })

  it('sends the first address to the short one, and names only the short one', () => {
    const old = 'inbox-bubble-map.vercel.app'
    const { redirects } = JSON.parse(read('vercel.json'))
    expect(redirects).toEqual([{ source: '/(.*)', has: [{ type: 'host', value: old }], destination: 'https://inboxbubble.vercel.app/$1', permanent: true }])
    // '/:path*' skips the start page itself
    for (const path of ['/', '/guide.html', '/api/google/login']) expect(path).toMatch(new RegExp(`^${redirects[0].source}$`))
    for (const file of ['index.html', 'README.md', 'SECURITY.md', ...files('src'), ...files('public')].filter((f) => /\.(html|md|tsx?|txt|xml)$/.test(f))) expect(read(file), file).not.toContain(old)
  })

  it('has contact headings and an error page in every language', () => {
    for (const lang of ['en', 'fr', 'ar']) {
      expect(read('public/privacy.html')).toContain(`id="${lang}-contact"`)
      expect(read('public/404.html')).toContain(`<section lang="${lang}"`)
    }
  })

  it('documents every environment variable the code reads', () => {
    const code = [...files('src'), ...files('api')].filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).map(read).join('\n')
    const used = new Set([...code.matchAll(/\benv\.([A-Z][A-Z0-9_]+)/g)].map((m) => m[1]))
    expect(used).toContain('GOOGLE_CLIENT_SECRET')
    for (const name of used) expect(read('.env.example'), name).toMatch(new RegExp(`${name}\\b`))
  })

  it('tracks no secrets, builds or tool folders', () => {
    const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')
    expect(tracked.filter((f) => /^\.env(?!\.example$)|^(dist|node_modules|\.serena)\//.test(f))).toEqual([])
  })
})
