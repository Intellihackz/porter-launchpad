# Porter design direction

## Reference

Follow the user-provided “Typeset terminal on white paper” reference: compact, precise,
monochrome, typography-led. This is a visual direction only; Porter is not affiliated with
Vercel and must not use Vercel's name or claims.

## Product truth

- Token launches and trading on Solana are available today.
- ML-DSA-65 / NIST FIPS 204 signs a wallet-bound launch intent and off-chain launch receipt.
- The connected Solana wallet still signs on-chain transactions; trades are not PQ-signed.
- The browser JavaScript implementation is unaudited and does not claim constant-time execution.

Do not describe Solana transactions as natively quantum-safe or imply that receipts are enforced
on-chain.

## System

- Canvas `#fafafa`; surfaces `#ffffff`; borders `#ebebeb`; primary text `#171717`;
  supporting text `#4d4d4d`.
- Use `#297a3a` sparingly for success states. Preserve meaningful transaction status colors where
  removing them would make market information less clear.
- Geist Sans handles headings and interface text. Geist Mono handles code, labels, and metadata.
- Headings use regular weight with tight tracking. Labels use compact, uppercase monospace.
- Controls and cards use a maximum 6px radius. Separate surfaces with hairline borders rather than
  shadows or colored fills.
- The header stays minimal. Its launch action remains available outside the hero.
- The landing hero has no launch CTA. Explore is embedded below the hero, and the navigation item
  scrolls to that section. The standalone `/explore` route remains supported.
- Use the black triangle as Porter's geometric mark. Do not introduce the reference brand's logo,
  name, or product claims.
