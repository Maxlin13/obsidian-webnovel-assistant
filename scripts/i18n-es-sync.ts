import * as fs from 'fs';
import * as path from 'path';

type TranslationData = Record<string, string>;

const i18nDir = path.join(__dirname, '../src/i18n');
const enPath = path.join(i18nDir, 'en.json');
const esPath = path.join(i18nDir, 'es.json');

const mode = process.argv[2];

function loadJson(filePath: string): TranslationData {
	if (!fs.existsSync(filePath)) {
		throw new Error(`File not found: ${filePath}`);
	}

	const content = fs.readFileSync(filePath, 'utf8');

	try {
		return JSON.parse(content) as TranslationData;
	} catch {
		throw new Error(`Invalid JSON: ${filePath}`);
	}
}

function saveJson(filePath: string, data: TranslationData): void {
	fs.writeFileSync(
		filePath,
		JSON.stringify(data, null, '\t') + '\n',
		'utf8'
	);
}

function getMissingKeys(
	reference: TranslationData,
	translation: TranslationData
): string[] {
	return Object.keys(reference).filter(
		key => !Object.prototype.hasOwnProperty.call(translation, key)
	);
}

function getObsoleteKeys(
	reference: TranslationData,
	translation: TranslationData
): string[] {
	return Object.keys(translation).filter(
		key => !Object.prototype.hasOwnProperty.call(reference, key)
	);
}

function printKeys(title: string, keys: string[]): void {
	console.log(`\n${title}`);

	for (const key of keys) {
		console.log(`  - ${key}`);
	}
}

function runCheck(
	enData: TranslationData,
	esData: TranslationData
): boolean {
	const missingKeys = getMissingKeys(enData, esData);
	const obsoleteKeys = getObsoleteKeys(enData, esData);

	console.log('🔍 Checking English ↔ Spanish translation...');
	console.log(`   en.json: ${Object.keys(enData).length} keys`);
	console.log(`   es.json: ${Object.keys(esData).length} keys`);

	if (missingKeys.length === 0 && obsoleteKeys.length === 0) {
		console.log('\n✅ Spanish translation is synchronized.');
		return true;
	}

	if (missingKeys.length > 0) {
		printKeys(
			`❌ Missing in es.json (${missingKeys.length}):`,
			missingKeys
		);
	}

	if (obsoleteKeys.length > 0) {
		printKeys(
			`⚠️ Obsolete in es.json (${obsoleteKeys.length}):`,
			obsoleteKeys
		);
	}

	console.log('\n❌ Spanish translation needs synchronization.');

	return false;
}

function runSync(
	enData: TranslationData,
	esData: TranslationData
): boolean {
	const missingKeys = getMissingKeys(enData, esData);
	const obsoleteKeys = getObsoleteKeys(enData, esData);

	console.log('🌐 Synchronizing Spanish translation...');
	console.log(`   en.json: ${Object.keys(enData).length} keys`);
	console.log(`   es.json: ${Object.keys(esData).length} keys`);

	if (missingKeys.length === 0) {
		console.log('\n✅ No missing keys.');
	} else {
		console.log(
			`\n🔄 Adding ${missingKeys.length} new keys to the end of es.json...`
		);

		for (const key of missingKeys) {
			// Temporary English value.
			// Translate this manually before running the sort command.
			esData[key] = enData[key];
		}

		saveJson(esPath, esData);

		console.log('✅ New keys added to the end of es.json.');
	}

	if (obsoleteKeys.length > 0) {
		printKeys(
			`⚠️ Obsolete keys found in es.json (${obsoleteKeys.length}):`,
			obsoleteKeys
		);

		console.log(
			'\nℹ️ Obsolete keys were NOT removed automatically.'
		);
	}

	console.log(
		`\n📊 Result: es.json now contains ${Object.keys(esData).length} keys.`
	);

	return true;
}

function main(): void {
	if (mode !== '--check' && mode !== '--sync') {
		console.error('Usage:');
		console.error('  tsx scripts/i18n-es-sync.ts --check');
		console.error('  tsx scripts/i18n-es-sync.ts --sync');
		process.exit(1);
	}

	try {
		const enData = loadJson(enPath);
		const esData = loadJson(esPath);

		if (mode === '--check') {
			const success = runCheck(enData, esData);
			process.exit(success ? 0 : 1);
		}

		runSync(enData, esData);
	} catch (error) {
		console.error(
			`❌ ${error instanceof Error ? error.message : String(error)}`
		);

		process.exit(1);
	}
}

main();