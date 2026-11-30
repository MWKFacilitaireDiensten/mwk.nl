---
name: nieuw-kennisartikel
description: Zet een nieuw kennisartikel (sectie "Nieuws" in het menu, map /nieuws/) op de MWK-website, inclusief overzichtskaart, sitemap en LinkedIn-post/carrousel. Gebruik dit wanneer Karsten een artikeltekst (en eventueel een foto) aanlevert voor de kennissectie.
---

# Nieuw kennisartikel plaatsen

Het voorbeeld en sjabloon is `nieuws/onderhoudscontracten-nieuwe-vve.html`. Volg die opbouw precies.

## Stappen

1. **Slug kiezen**: kort, met koppeltekens, zonder lidwoorden (bijv. `glasbewassing-hoe-vaak`).
2. **Foto** (als die er is): zet hem in `images/nieuws/` als
   - `<slug>.jpg`: liggend, liefst 2400px breed, JPG-kwaliteit ~90
   - `<slug>-og.jpg`: precies 1200×630 (de linkvoorvertoning op LinkedIn/WhatsApp)
   Python is niet geïnstalleerd; gebruik PowerShell met `System.Drawing`.
   Geen foto? Gebruik een passende foto uit `images/optimized/`.
   Let op scherpte: de omslag wordt breed (21:9) bijgesneden tot 1200px breed. Vraag om een liggende foto van
   minstens 2400px breed; is de foto kleiner, meld dan dat hij op scherpe schermen wat zacht oogt. Sla JPEG op met hoge kwaliteit (~90+).
3. **Artikelpagina**: kopieer het voorbeeldartikel naar `nieuws/<slug>.html` en pas aan:
   - `<title>`, meta description, canonical, alle `og:`-tags, `article:published_time`
   - beide JSON-LD-blokken (BlogPosting + BreadcrumbList)
   - categorielabel, h1 (het deel in `<strong>` wordt turquoise), datum, leestijd (~200 woorden per minuut)
   - omslagfoto en alt-tekst
   - de inhoud binnen `<article class="article__body prose">`; houd het mobiele inhoudsblok (`k-toc-mobile`) bovenaan, de deelbalk, auteur en terug-link onderaan
   - het verborgen formulierveld `name="pagina"` (zodat aanvragen herkenbaar zijn)
   De inhoudsopgave wordt automatisch gemaakt uit de `<h2>`-koppen. Geef iedere h2 een `id`.
   Gebruik `data-toc-label="..."` voor een kortere naam in de inhoudsopgave.
4. **Schrijf het als een echt artikel**: doorlopende alinea's (`<p>`) onder gewone `<h2>`-tussenkoppen.
   Geen opsommingen met vetgedrukte "snelle koppen", geen kaartjes, tipkaders of checklists in de tekst.
   Zet aanbevelingen en opsommingen om in lopende zinnen. Alleen `k-lead` (eerste alinea) en het
   afsluitende `k-cta`-blok gebruiken (lichtgrijs zoals het deelblok, blauwe koppen, knoppen `btn--accent` + `btn--outline-dark`; geen donkerblauwe blokken). (De overige classes in `css/kennis.css` bestaan nog, maar
   Karsten wil ze niet in artikelen.)
5. **Overzicht** `nieuws/index.html`: voeg een `<article class="k-post">`-kaart bovenaan het raster toe.
   Het nieuwste artikel krijgt `k-post--featured` en het label "Nieuw"; haal die weg bij het vorige.
   Gebruik `data-categorie` (filters verschijnen vanzelf vanaf 2 categorieën).
6. **LinkedIn**: voeg bovenaan `nieuws/artikelen.js` een blok toe met `posttekst` (met `{link}`, max. 3.000 tekens,
   de eerste twee regels moeten pakken), `beeldtitel` en 4–6 `slides` (titel + 3–4 korte punten).
   De cover- en contactslide maakt de tool zelf.
7. **Sitemap**: voeg de artikel-URL toe aan `sitemap.xml` en zet de `lastmod` van `/nieuws/` op vandaag.
8. **Controleren**: maak screenshots met headless Chrome (desktop 1440px; mobiel via een iframe van 390px, want
   headless Chrome is minimaal ~500px breed) en open `nieuws/linkedin-post.html#<slug>`.

## Schrijfstijl
Nederlands, u-vorm, zakelijk maar toegankelijk, korte zinnen.
Doelgroep: VvE-besturen, vastgoedbeheerders en woningcorporaties.
