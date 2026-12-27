import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareVersions, compatibilityMatrix } from '../tools/ci-compat-matrix.mjs'

test('compatibility matrix puts coverage on the newest host line', () => {
  const matrix = compatibilityMatrix()
  const covered = matrix.include.filter(lane => lane.coverage)
  assert.equal(covered.length, 1)
  assert.equal(covered[0].dsh, '0.4.0-rc.1')
})

test('the 0.4.0-rc.1 CI workspace resolves the host SDK and React 19', {
  skip: process.env.DSH_VERSION !== '0.4.0-rc.1' && 'requires the assembled rc.1 CI lane',
}, () => {
  const { devDependencies: dev } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(dev['@deepseek-ai/dsh-tools'], '0.4.0-rc.1')
  assert.equal(dev['@deepseek-ai/cordis'], '~4.3.0')
  assert.equal(dev['@deepseek-ai/schemastery'], '~3.21.0')
  assert.equal(dev.react, '^19.3.1')
  assert.equal(dev['react-dom'], '^19.3.1')
})

test('adding a newer prerelease moves coverage without editing the gate', () => {
  const matrix = compatibilityMatrix([
    { dsh: '0.2.3-alpha.3', browser_suite: 'smoke' },
    { dsh: '0.2.3-alpha.4', browser_suite: 'smoke' },
    { dsh: '0.3.0-alpha.1', browser_suite: 'smoke' },
  ])
  assert.deepEqual(matrix.include.map(lane => lane.coverage), [false, false, true])
})

test('version precedence follows semver release and prerelease ordering', () => {
  assert.ok(compareVersions('0.2.3-alpha.10', '0.2.3-alpha.3') > 0)
  assert.ok(compareVersions('0.2.3', '0.2.3-alpha.10') > 0)
  assert.ok(compareVersions('0.2.3-rc.1', '0.2.3-alpha.10') > 0)
  assert.ok(compareVersions('0.2.3-alpha.3', '0.2.2-rc.5') > 0)
  assert.ok(compareVersions('0.3.0-alpha.1', '0.2.3-alpha.10') > 0)
  assert.ok(compareVersions('0.3.0-rc.1', '0.3.0-alpha.1') > 0)
  assert.ok(compareVersions('0.4.0-alpha.1', '0.3.0-rc.5') > 0)
  assert.ok(compareVersions('0.4.0-alpha.2', '0.4.0-alpha.1') > 0)
  assert.equal(compareVersions('0.2.3-alpha.3+build.1', '0.2.3-alpha.3'), 0)
})
