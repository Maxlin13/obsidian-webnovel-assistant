import * as fs from 'fs';
import * as path from 'path';

type TranslationData = Record<string, string>;

const i18nDir = path.join(__dirname, '../src/i18n');
const enPath = path.join(i18nDir, 'en.json');
const esPath = path.join(i18nDir, 'es.json');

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

function sortSpanish(
	enData: TranslationData,
	esData: TranslationData
): TranslationData {
	const sorted: TranslationData = {};

	// First: all keys that exist in en.json,
	// following exactly the same order.
	for (const key of Object.keys(enData)) {
		if (Object.prototype.hasOwnProperty.call(esData, key)) {
			sorted[key] = esData[key];
		}
	}

	// Second: keep obsolete Spanish keys at the end.
	for (const key of Object.keys(esData)) {
		if (!Object.prototype.hasOwnProperty.call(enData, key)) {
			sorted[key] = esData[key];
		}
	}

	return sorted;
}

function main(): void {
	console.log('📐 Ordering Spanish translation...');

	try {
		const enData = loadJson(enPath);
		const esData = loadJson(esPath);

		const sortedData = sortSpanish(enData, esData);

		saveJson(esPath, sortedData);

		const enKeys = Object.keys(enData);
		const esKeys = Object.keys(esData);

		const matchingKeys = enKeys.filter(
			(key, index) => key === Object.keys(sortedData)[index]
		).length;

		const obsoleteKeys = esKeys.filter(
			key => !Object.prototype.hasOwnProperty.call(enData, key)
		);

		console.log(`   en.json: ${enKeys.length} keys`);
		console.log(`   es.json: ${esKeys.length} keys`);
		console.log(`   Matching order: ${matchingKeys}/${enKeys.length}`);

		if (obsoleteKeys.length > 0) {
			console.log(
				`   ⚠️ Obsolete keys kept at the end: ${obsoleteKeys.length}`
			);
		}

		console.log('\n✅ es.json ordered to match en.json.');
	} catch (error) {
		console.error(
			`❌ ${error instanceof Error ? error.message : String(error)}`
		);

		process.exit(1);
	}
}

main();