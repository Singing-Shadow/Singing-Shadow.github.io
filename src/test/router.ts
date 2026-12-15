import { flushPromises, mount } from '@vue/test-utils'
import type { ComponentMountingOptions } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import type { Component } from 'vue'

import { reveal } from '@/directives/reveal'

const Dummy = { template: '<div />' }

export async function createTestRouter(initial = '/'): Promise<Router> {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Dummy },
      { path: '/gallery', name: 'gallery', component: Dummy },
      { path: '/ranking', name: 'ranking', component: Dummy },
      { path: '/catalog', name: 'catalog', component: Dummy },
      { path: '/favorites', name: 'favorites', component: Dummy },
      { path: '/works/:id', name: 'work', component: Dummy },
      { path: '/authors/:name', name: 'author', component: Dummy },
      { path: '/series/:name', name: 'series', component: Dummy },
      { path: '/about', name: 'about', component: Dummy },
      { path: '/:pathMatch(.*)*', name: 'not-found', component: Dummy },
    ],
  })
  await router.push(initial)
  await router.isReady()
  return router
}

export async function mountWithRouter(
  component: Component,
  options: { route?: string; props?: Record<string, unknown> } = {},
) {
  const router = await createTestRouter(options.route ?? '/')
  const mountOptions: ComponentMountingOptions<Record<string, unknown>> = {
    props: options.props,
    global: {
      plugins: [router],
      directives: { reveal },
      stubs: { Teleport: true },
    },
    attachTo: document.body,
  }
  const wrapper = mount(component, mountOptions)
  await flushPromises()
  return { wrapper, router }
}
