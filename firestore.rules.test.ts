import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');

test('firestore.rules exists and enforces hardened security primitives', () => {
  assert.equal(fs.existsSync(rulesPath), true, 'firestore.rules must exist');
  const content = fs.readFileSync(rulesPath, 'utf8');

  assert.match(content, /rules_version\s*=\s*'2'/);
  assert.match(content, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(content, /function isValidId\(id\)/);
  assert.match(content, /function isVerified\(\)/);
  assert.match(content, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(content, /affectedKeys\(\)\.hasOnly\(/);

  // Verify every collection from firebase-blueprint.json is matched
  const blueprint = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
  );
  const collectionPaths = Object.keys(blueprint.firestore || {});
  for (const colPath of collectionPaths) {
    const colName = colPath.split('/').filter(Boolean)[0];
    assert.match(
      content,
      new RegExp(`match\\s+/${colName}/`),
      `Missing match block for collection ${colName}`
    );
  }
});

test('unfiltered collection list rules avoid unqueried existing() constraints', () => {
  const content = fs.readFileSync(rulesPath, 'utf8');
  const unfilteredVerifiedCols = [
    'school_settings',
    'user_profiles',
    'classes',
    'schedules',
    'academic_events',
    'announcements',
    'attendance',
    'lms_items',
  ];
  for (const col of unfilteredVerifiedCols) {
    const blockMatch = content.match(new RegExp(`match\\s+/${col}/\\{[^}]+\\}\\s*\\{([\\s\\S]*?)\\n\\s{4}\\}`));
    assert.ok(blockMatch, `Match block for ${col} should exist`);
    assert.match(blockMatch[1], /allow list:\s*if isVerified\(\);/, `${col} list rule must allow isVerified()`);
  }

  const unfilteredStaffCols = ['ppdb_registrations', 'teacher_journals', 'gtk_attendance'];
  for (const col of unfilteredStaffCols) {
    const blockMatch = content.match(new RegExp(`match\\s+/${col}/\\{[^}]+\\}\\s*\\{([\\s\\S]*?)\\n\\s{4}\\}`));
    assert.ok(blockMatch, `Match block for ${col} should exist`);
    assert.match(blockMatch[1], /allow list:\s*if isStaff\(\);/, `${col} list rule must allow isStaff()`);
  }
});

