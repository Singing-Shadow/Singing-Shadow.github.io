<script setup lang="ts">
import { ArrowRight, ArrowUpRight, Shuffle, Sparkles } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import ArtworkImage from '@/components/ArtworkImage.vue'
import ArtworkRow from '@/components/ArtworkRow.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import SeriesCard from '@/components/SeriesCard.vue'
import SpotlightCard from '@/components/SpotlightCard.vue'
import { artworksById, newestArtworks, popularArtworks, series, stats } from '@/data/catalog'
import { SITE } from '@/data/site'
import { usePageMeta } from '@/composables/usePageMeta'
import { assetUrl } from '@/lib/asset'
import { formatCount } from '@/lib/format'
import { dailyArtwork, pickRandomArtwork } from '@/lib/random'

const router = useRouter()

usePageMeta({
  title: 'Pising · 私选插画收藏馆',
  fullTitle: true,
  description: SITE.description,
  path: '/',
})

const hero = computed(() => artworksById.get(SITE.heroId) ?? newestArtworks[0]!)
const spotlights = computed(() =>
  SITE.spotlights
    .map((spotlight) => ({ ...spotlight, artwork: artworksById.get(spotlight.id) }))
    .filter((item) => item.artwork !== undefined),
)
const featureSpotlight = computed(() => spotlights.value[0])
const sideSpotlights = computed(() => spotlights.value.slice(1))
const ranking = computed(() => popularArtworks.slice(0, 5))
const today = dailyArtwork()
const recent = computed(() => newestArtworks.slice(0, 8))
const heroTo = computed(() => ({ name: 'work', params: { id: hero.value.id } }))

const statsRow = [
  { value: stats.artworks, label: '幅作品' },
  { value: stats.images, label: '张图像' },
  { value: stats.authors, label: '位作者' },
  { value: stats.series, label: '个系列' },
]

function randomWork(): void {
  const artwork = pickRandomArtwork(hero.value.id)
  void router.push({ name: 'work', params: { id: artwork.id } })
}
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="container-wide hero__grid">
        <div class="hero__copy">
          <p class="eyebrow">
            <Sparkles :size="13" aria-hidden="true" /> Private illustration archive
          </p>
          <h1 class="hero__title">
            把喜欢的画，<br />
            <span class="hero__title-accent">收进一座</span><br />
            小小的美术馆。
          </h1>
          <p class="lede hero__lede">
            从 {{ SITE.startedYear }} 年开始，我在 Pixiv
            上收集那些让我停下来的画。这里没有算法推荐，
            也没有信息流——只有一份私人的偏爱，按系列、作者与标签，安静地摊开。
          </p>

          <div class="hero__stats" aria-label="馆藏统计">
            <div v-for="item in statsRow" :key="item.label" class="hero__stat">
              <strong>{{ item.value }}</strong>
              <span>{{ item.label }}</span>
            </div>
          </div>

          <div class="hero__actions">
            <RouterLink to="/gallery" class="btn btn--primary btn--lg">
              进入画廊
              <ArrowRight :size="17" aria-hidden="true" />
            </RouterLink>
            <button type="button" class="btn btn--ghost btn--lg" @click="randomWork">
              <Shuffle :size="16" aria-hidden="true" />
              随机看一幅
            </button>
          </div>

          <p class="hero__daily">
            <span>今日一画</span>
            <RouterLink :to="{ name: 'work', params: { id: today.id } }">
              《{{ today.title }}》 · {{ today.author }}
              <ArrowUpRight :size="13" aria-hidden="true" />
            </RouterLink>
          </p>
        </div>

        <div class="hero__visual">
          <div class="hero__art">
            <RouterLink
              :to="heroTo"
              class="hero__art-link"
              :aria-label="`查看馆藏精选《${hero.title}》`"
            >
              <ArtworkImage
                :image="hero.cover"
                :alt="`${hero.title} — ${hero.author}`"
                sizes="(max-width: 900px) 88vw, 42vw"
                eager
              />
            </RouterLink>
            <div class="hero__art-meta">
              <span class="hero__art-index">COLLECTION 001</span>
              <div>
                <RouterLink :to="heroTo" class="hero__art-title">{{ hero.title }}</RouterLink>
                <RouterLink
                  :to="{ name: 'author', params: { name: hero.author } }"
                  class="hero__art-author"
                >
                  {{ hero.author }}
                </RouterLink>
              </div>
            </div>
          </div>

          <span class="hero__chip hero__chip--top" aria-hidden="true">
            {{ hero.series }} series
          </span>
          <span class="hero__chip hero__chip--bottom" aria-hidden="true">
            {{ formatCount(stats.artworks, 'works') }}
          </span>
          <span class="hero__vertical" aria-hidden="true">SINCE {{ SITE.startedYear }}</span>
          <span class="hero__ring" aria-hidden="true"></span>
        </div>
      </div>
    </section>

    <section v-reveal class="section">
      <div class="container-wide">
        <SectionHeading
          eyebrow="Spotlight"
          title="本期精选"
          description="三幅值得多看一会儿的画。不是排名，只是此刻的偏爱。"
          link-to="/gallery"
          link-label="浏览全部作品"
        />
        <div v-if="featureSpotlight" class="spotlight-layout">
          <SpotlightCard
            class="spotlight-layout__feature"
            :artwork="featureSpotlight.artwork!"
            :kicker="featureSpotlight.kicker"
            :note="featureSpotlight.note"
            :index="0"
            variant="feature"
          />
          <div class="spotlight-layout__side">
            <SpotlightCard
              v-for="(item, index) in sideSpotlights"
              :key="item.id"
              :artwork="item.artwork!"
              :kicker="item.kicker"
              :note="item.note"
              :index="index + 1"
              variant="side"
            />
          </div>
        </div>
      </div>
    </section>

    <section v-reveal class="section section--tight">
      <div class="container-wide home__split">
        <div class="home__ranking">
          <SectionHeading
            eyebrow="Popular"
            title="被收藏最多的画"
            description="新收录作品读取 Pixiv 实际书签数，旧作品按收藏标签推算，仅供浏览参考。"
            link-to="/ranking"
            link-label="完整排行榜"
          />
          <div class="ranking-list">
            <ArtworkRow
              v-for="(artwork, index) in ranking"
              :key="artwork.id"
              :artwork="artwork"
              :rank="index + 1"
              :show-tags="false"
            />
          </div>
        </div>

        <aside v-reveal class="about-card">
          <div class="about-card__art">
            <img
              :src="assetUrl('brand/partner-93.webp')"
              alt="Pising 看板娘"
              width="260"
              height="260"
            />
          </div>
          <p class="eyebrow">About this archive</p>
          <h2>不是画廊，<br />是一本私人的画册。</h2>
          <p>
            Pising 最初只是 2024 年一个笨拙的静态网页。现在它被重新整理：更快的图片、
            更清楚的分类，以及一个愿意慢慢逛下去的界面。
          </p>
          <RouterLink to="/about" class="about-card__link">
            读一读它的来历
            <ArrowUpRight :size="14" aria-hidden="true" />
          </RouterLink>
        </aside>
      </div>
    </section>

    <section v-reveal class="section">
      <div class="container-wide">
        <SectionHeading
          eyebrow="Series"
          title="按系列漫游"
          :description="`${stats.series} 个系列，从 Arcaea 的玻璃世界到幻想乡的午后。`"
          link-to="/gallery"
          link-label="全部系列"
        />
        <div class="series-grid">
          <SeriesCard v-for="item in series" :key="item.name" :item="item" />
        </div>
      </div>
    </section>

    <section v-reveal class="section section--tight">
      <div class="container-wide">
        <SectionHeading
          eyebrow="Recently added"
          title="最近收录"
          description="按收录顺序排列的最新八幅。"
          link-to="/gallery"
          link-label="进入画廊"
        />
        <ArtworkGrid :works="recent" />
        <div class="home__more">
          <RouterLink to="/gallery" class="btn btn--ghost">
            查看全部 {{ stats.artworks }} 幅作品
            <ArrowRight :size="15" aria-hidden="true" />
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  overflow: hidden;
}

.hero {
  position: relative;
  padding-top: clamp(28px, 5vw, 64px);
  padding-bottom: clamp(56px, 8vw, 100px);
}

.hero::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  content: '';
  background-image: radial-gradient(var(--line-strong) 0.7px, transparent 0.7px);
  background-size: 22px 22px;
  mask-image: radial-gradient(70% 60% at 55% 36%, #000 30%, transparent 100%);
  opacity: 0.55;
}

.hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: clamp(40px, 6vw, 84px);
  align-items: center;
}

.hero__copy {
  position: relative;
  z-index: 2;
}

.hero__title {
  margin-top: 20px;
  font-family: var(--font-display);
  font-size: clamp(2.9rem, 6vw, 5.4rem);
  font-weight: 600;
  line-height: 1.06;
  letter-spacing: -0.035em;
  color: var(--ink);
}

.hero__title-accent {
  color: var(--brand-ink);
}

.hero__lede {
  margin-top: 24px;
}

.hero__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  margin-top: 28px;
}

.hero__stat {
  display: flex;
  gap: 6px;
  align-items: baseline;
  padding: 0 22px;
  border-left: 1px solid var(--line);
}

.hero__stat:first-child {
  padding-left: 0;
  border-left: 0;
}

.hero__stat strong {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 600;
  line-height: 1;
  color: var(--ink);
}

.hero__stat span {
  font-size: 0.68rem;
  color: var(--faint);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 32px;
}

.hero__daily {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-top: 26px;
  font-size: 0.74rem;
  color: var(--faint);
}

.hero__daily > span {
  padding: 2px 7px;
  font-size: 0.63rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--rose-strong);
  background: var(--rose-soft);
  border-radius: var(--radius-xs);
}

.hero__daily a {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: var(--muted);
  transition: color 0.2s var(--ease);
}

.hero__daily a:hover {
  color: var(--brand-ink);
}

.hero__visual {
  position: relative;
  display: flex;
  justify-content: flex-end;
  padding: 18px 0 18px 24px;
}

.hero__art {
  position: relative;
  z-index: 2;
  width: min(100%, 430px);
  padding: 10px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  transform: rotate(1.4deg);
  transition: transform 0.6s var(--ease-out);
}

.hero__visual:hover .hero__art {
  transform: rotate(0.4deg) translateY(-4px);
}

.hero__art-link {
  display: block;
  overflow: hidden;
  border-radius: 4px;
}

.hero__art-link :deep(.artwork-image) {
  aspect-ratio: 4 / 5 !important;
}

.hero__art-link :deep(.artwork-image__img) {
  object-position: center 30%;
}

.hero__art-meta {
  display: flex;
  gap: 14px;
  align-items: flex-end;
  justify-content: space-between;
  padding: 12px 4px 4px;
}

.hero__art-index {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--faint);
  white-space: nowrap;
}

.hero__art-meta > div {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
}

.hero__art-title {
  overflow: hidden;
  max-width: 100%;
  font-family: var(--font-display);
  font-size: 1.1rem;
  line-height: 1.25;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero__art-author {
  font-size: 0.7rem;
  color: var(--muted);
}

.hero__chip {
  position: absolute;
  z-index: 3;
  padding: 6px 11px;
  font-size: 0.62rem;
  font-weight: 650;
  letter-spacing: 0.1em;
  color: var(--ink-2);
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(10px);
  text-transform: uppercase;
}

.hero__chip--top {
  top: 34px;
  right: -16px;
  transform: rotate(-3deg);
}

.hero__chip--bottom {
  bottom: 8px;
  left: 36px;
  color: var(--brand-ink);
  transform: rotate(2deg);
}

.hero__vertical {
  position: absolute;
  right: -10px;
  bottom: 87px;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.28em;
  color: var(--faint);
  writing-mode: vertical-rl;
}

.hero__ring {
  position: absolute;
  top: 9%;
  left: 5%;
  width: 78%;
  aspect-ratio: 1;
  border: 1px dashed var(--line-strong);
  border-radius: 50%;
  opacity: 0.7;
}

.spotlight-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 0.82fr);
  gap: clamp(18px, 2.6vw, 34px);
  align-items: start;
}

.spotlight-layout__side {
  display: flex;
  flex-direction: column;
  gap: clamp(18px, 2.4vw, 30px);
}

.home__split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.75fr);
  gap: clamp(32px, 5vw, 72px);
  align-items: start;
}

.ranking-list {
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.about-card {
  position: relative;
  padding: 24px;
  overflow: hidden;
  background: radial-gradient(circle at 92% 4%, var(--rose-soft), transparent 42%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.about-card__art {
  position: absolute;
  top: -18px;
  right: -8px;
  width: 150px;
  opacity: 0.95;
  pointer-events: none;
}

.about-card__art img {
  width: 100%;
  height: auto;
  object-fit: contain;
  filter: drop-shadow(0 12px 24px rgba(17, 24, 39, 0.12));
}

.about-card h2 {
  position: relative;
  margin-top: 60px;
  font-family: var(--font-display);
  font-size: clamp(1.7rem, 2.6vw, 2.2rem);
  font-weight: 600;
  line-height: 1.25;
}

.about-card > p:not(.eyebrow) {
  position: relative;
  max-width: 30ch;
  margin-top: 14px;
  font-size: 0.85rem;
  line-height: 1.8;
  color: var(--muted);
}

.about-card__link {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  margin-top: 20px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--brand-ink);
  border-bottom: 1px solid color-mix(in srgb, var(--brand) 40%, transparent);
  transition: border-color 0.2s var(--ease);
}

.about-card__link:hover {
  border-color: var(--brand);
}

.series-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(10px, 1.5vw, 18px);
}

.home__more {
  display: flex;
  justify-content: center;
  margin-top: 34px;
}

@media (max-width: 1080px) {
  .hero__grid {
    grid-template-columns: 1fr;
    gap: 44px;
  }

  .hero__visual {
    justify-content: center;
    padding: 0;
  }

  .hero__art {
    width: min(88vw, 380px);
  }

  .hero__chip--top {
    right: 4%;
  }

  .hero__chip--bottom {
    left: 4%;
  }

  .hero__vertical {
    right: 4%;
  }

  .hero__ring {
    top: 4%;
    left: 20%;
    width: 60%;
  }

  .home__split {
    grid-template-columns: 1fr;
  }

  .about-card {
    max-width: 560px;
  }

  .series-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .spotlight-layout {
    grid-template-columns: 1fr;
  }

  .spotlight-layout__side {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 640px) {
  .hero {
    padding-top: 14px;
  }

  .hero__stat {
    padding: 0 14px;
  }

  .hero__stat strong {
    font-size: 1.35rem;
  }

  .hero__stat span {
    font-size: 0.62rem;
  }

  .hero__actions .btn {
    flex: 1;
  }

  .spotlight-layout__side {
    grid-template-columns: 1fr;
  }

  .series-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .about-card {
    padding: 20px;
  }

  .about-card__art {
    width: 120px;
  }
}

/* Landscape phones / short windows: keep the hero above the fold. */
@media (orientation: landscape) and (max-height: 620px) {
  .hero {
    padding-top: 18px;
    padding-bottom: 32px;
  }

  .hero__grid {
    gap: 32px;
  }

  .hero__title {
    margin-top: 10px;
    font-size: clamp(2.2rem, 4.4vw, 3.4rem);
  }

  .hero__lede {
    margin-top: 14px;
    font-size: 0.9rem;
    line-height: 1.65;
  }

  .hero__stats {
    margin-top: 16px;
  }

  .hero__actions {
    margin-top: 18px;
  }

  .hero__daily {
    margin-top: 14px;
  }

  .hero__visual {
    padding: 0;
  }

  .hero__art {
    width: min(100%, 340px);
  }

  .hero__vertical,
  .hero__ring {
    display: none;
  }

  .spotlight-layout__feature :deep(.spotlight-card__media .artwork-image) {
    aspect-ratio: 16 / 10 !important;
  }
}

/* Ultra-wide: keep the feature and side column proportionate. */
@media (min-aspect-ratio: 2 / 1) and (min-width: 1200px) {
  .hero__grid {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  }

  .hero__art {
    width: min(100%, 460px);
  }

  .spotlight-layout {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
  }

  .series-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}
</style>
