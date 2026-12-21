import { BetaTester } from './sections/BetaTester'
import { Enterprise } from './sections/Enterprise'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { Nav } from './sections/Nav'
import { Trust } from './sections/Trust'
import { WhatItDoes } from './sections/WhatItDoes'

// The page is a stack of independent sections. Copy for each lives in
// src/content.ts.
export function App() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <WhatItDoes />
        <Trust />
        <Enterprise />
        <BetaTester />
      </main>
      <Footer />
    </>
  )
}
