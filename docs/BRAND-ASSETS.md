# Brand assets

The start screen names the mail service behind each button with a small mark. The marks belong to their owners, are used only to identify the service, and are not covered by this repository's license. They are bundled, so no page loads them from another site.

| Service | File | Source | Terms found |
|---|---|---|---|
| Gmail | none | Generic envelope from Lucide | Google asks for approval of its product logo through its [Partner Marketing Hub](https://partnermarketinghub.withgoogle.com/brands/google/branding-guidelines/how-to-show-googles-brand/). Not requested yet. |
| Outlook / Hotmail | `src/assets/providers/microsoft.svg` | [Microsoft sign-in symbol](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps) | Microsoft provides this symbol for sign-in buttons. Its [trademark rules](https://www.microsoft.com/en-us/legal/intellectualproperty/trademarks) forbid the Outlook icon without a license. |
| Yahoo Mail | `src/assets/providers/yahoo.svg` | Simple Icons 9.21.0 (CC0 file) | No public rules found. |
| iCloud Mail | none | Generic cloud from Lucide | [Apple](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html) forbids its icons without a license. |
| GMX | `src/assets/providers/gmx.svg` | [United Internet media center](https://www.united-internet.de/en/newsroom/media-center/logos.html) | The page states no rules. |
| Zoho Mail | none | Generic envelope from Lucide | [Zoho](https://www.zoho.com/branding/) asks for approval of its logo (branding@zohocorp.com). Not requested yet. |
| Fastmail | `src/assets/providers/fastmail.svg` | Fastmail site icon | Subject to Fastmail's marks agreement ([media kit](https://www.fastmail.com/media-kit/)). |
| AOL Mail | `src/assets/providers/aol.svg` | Simple Icons 13.21.0 (CC0 file) | No public rules found. |

Simple Icons licenses its files under CC0, not the trademarks they show ([disclaimer](https://github.com/simple-icons/simple-icons/blob/develop/DISCLAIMER.md)).

To drop a mark, remove its line in `src/components/ProviderLogo.tsx`: the button falls back to a mail icon.

## On the map

- Companies show the icon of their own website, fetched through `/api/logo`, to say who wrote.
- People show their initials and a badge for their mail provider. Gmail, Outlook (also Hotmail, Live and MSN), iCloud and Zoho get a plain envelope instead of their icon, for the reasons in the table above (`plainBadge` in `src/lib/display.ts`).
- The companies of the demo inbox are made up. Their logos are drawn for this project (`src/lib/demo-logos.ts`).

## Sign in with Google

`src/components/GoogleButton.tsx` follows the [branding guidelines](https://developers.google.com/identity/branding-guidelines) (light theme, rectangular shape). The page lets an app use the coloured "G" on its sign-in button when the button follows these rules; it names no separate approval. `src/assets/google-g.png` comes from Google's download bundle, unmodified (compared with the current bundle on 1 January 2027). The label uses Google Sans Medium (OFL 1.1, bundled); Arabic letters fall back to IBM Plex Sans Arabic.

The start screen and the connect dialog use this button. Everywhere else, Gmail is named by text and a plain envelope: the "G" outside a sign-in button, and the Gmail logo, still need approval.

## Sign in with Microsoft

`src/components/MicrosoftButton.tsx` follows the [branding guidelines](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps): the unmodified symbol and the measures and colours of Microsoft's own light button. The Outlook icon is not used.
