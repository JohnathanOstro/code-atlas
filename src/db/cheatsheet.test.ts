import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { ensurePremadePacks, PREMADE_PACKS, suggestPackIds } from '@/db/cheatsheet'
import { packFileSchema } from '@/domain/schemas'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(resetDb)

const pack = (id: string) => PREMADE_PACKS.find((p) => p.id === id)!
const text = (id: string) => pack(id).entries.map((e) => `${e.name}\n${e.syntax}\n${e.category}`).join('\n')

describe('premade packs in v0.2.0', () => {
  it('adds the new packs, all valid and with unique IDs', () => {
    const ids = PREMADE_PACKS.map((p) => p.id)
    expect(ids).toEqual(expect.arrayContaining(['python', 'pillow', 'pytest', 'git', 'c', 'cpp', 'csharp', 'dotnet-bcl', 'dotnet-cli', 'docker', 'pip', 'uv']))
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of PREMADE_PACKS) {
      expect(packFileSchema.safeParse(p).success, p.id).toBe(true)
      expect(new Set(p.entries.map((e) => `${e.category}/${e.name}`)).size, p.id).toBe(p.entries.length)
      expect(p.entries.filter((e) => e.dangerous).every((e) => !!e.danger?.trim()), p.id).toBe(true)
    }
  })

  it('C covers the required headers, compilation and linking with GCC and Clang', () => {
    const cats = new Set(pack('c').entries.map((e) => e.category))
    for (const h of ['stdio.h', 'stdlib.h', 'string.h', 'stdbool.h', 'stdint.h', 'stddef.h', 'time.h', 'math.h', 'ctype.h', 'assert.h', 'errno.h']) expect(cats.has(h), h).toBe(true)
    expect(text('c')).toMatch(/gcc .*-o app/)
    expect(text('c')).toMatch(/clang .*-o app/)
    expect(text('c')).toContain('-lm')
    expect(pack('c').entries.find((e) => e.name === 'gets')?.dangerous).toBe(true)
  })

  it('C++ covers the required headers and g++/clang++ with -I and -l', () => {
    const cats = new Set(pack('cpp').entries.map((e) => e.category))
    for (const h of ['<iostream>', '<string>', '<vector>', '<array>', '<map>', '<unordered_map>', '<set>', '<algorithm>', '<filesystem>', '<fstream>', '<sstream>', '<memory>', '<thread>', '<mutex>', '<chrono>']) expect(cats.has(h), h).toBe(true)
    expect(text('cpp')).toMatch(/g\+\+ .*-I include/)
    expect(text('cpp')).toMatch(/clang\+\+ /)
    expect(text('cpp')).toMatch(/-l\w+/)
    expect(pack('cpp').entries.find((e) => e.name === 'Remove files and folders')?.dangerous).toBe(true)
  })

  it('C# is split into language, .NET CLI and base class library packs', () => {
    expect(pack('csharp')).toMatchObject({ name: 'C# Language', tab: 'pl', language: 'C#' })
    expect(pack('dotnet-bcl')).toMatchObject({ name: '.NET Base Class Library', tab: 'pl', language: 'C#' })
    expect(pack('dotnet-cli')).toMatchObject({ name: '.NET CLI', tab: 'cli' })
    const cats = new Set(pack('dotnet-bcl').entries.map((e) => e.category))
    for (const ns of ['System', 'System.Collections.Generic', 'System.Linq', 'System.IO', 'System.Net.Http', 'System.Threading', 'System.Threading.Tasks']) expect(cats.has(ns), ns).toBe(true)
    for (const cmd of ['dotnet new', 'dotnet build', 'dotnet run', 'dotnet test', 'dotnet restore', 'dotnet publish', 'dotnet add package', 'dotnet tool']) expect(text('dotnet-cli'), cmd).toContain(cmd)
  })

  it('Docker, pip and uv are CLI tools and mark destructive commands', () => {
    for (const id of ['docker', 'pip', 'uv']) {
      expect(pack(id).tab).toBe('cli')
      expect(pack(id).entries.some((e) => e.dangerous), id).toBe(true)
    }
    expect(pack('docker').entries.find((e) => e.syntax.startsWith('docker system prune'))?.danger).toMatch(/volumes/)
    expect(text('uv')).toContain('uv add')
    expect(text('pip')).toContain('pip install')
  })

  it('suggests the new packs for matching stacks and never suggests unknown ones', () => {
    expect(suggestPackIds(['C#']).sort()).toEqual(['csharp', 'dotnet-bcl', 'dotnet-cli'])
    expect(suggestPackIds(['C', 'C++'])).toEqual(['c', 'cpp'])
    expect(suggestPackIds(['Docker', 'uv', 'pip', 'Rust'])).toEqual(['docker', 'uv', 'pip'])
    expect(suggestPackIds(['Python', 'Pillow', 'pytest', 'Git'])).toEqual(['python', 'pillow', 'pytest', 'git'])
  })

  it('installs new packs into an existing v0.1 database without touching projects', async () => {
    const project = await makeProject('Old project')
    await db.projects.update(project.id, { packIds: ['python', 'git'] })
    await ensurePremadePacks()
    const installed = (await db.cheatsheetPacks.toArray()).map((p) => p.id)
    expect(installed).toEqual(expect.arrayContaining(['c', 'cpp', 'csharp', 'dotnet-bcl', 'dotnet-cli', 'docker', 'pip', 'uv', 'python', 'git']))
    expect((await db.projects.get(project.id))?.packIds).toEqual(['python', 'git']) // project selection unchanged
    expect(await db.cheatsheetEntries.where('packId').equals('uv').count()).toBeGreaterThan(20)
    await ensurePremadePacks() // idempotent
    expect(await db.cheatsheetPacks.where('id').equals('uv').count()).toBe(1)
  })
})
