/* eslint no-new: "off" */
const appRoot = require("app-root-path");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { xml2js } = require("xml-js");

const PurgeSvg = require("./../src");
const rootPath = appRoot.path;

const deleteFolderRecursive = (path) => {
	if (fs.existsSync(path)) {
		for (const file of fs.readdirSync(path)) {
			const curPath = `${path}/${file}`;

			if (fs.lstatSync(curPath).isDirectory()) {
				deleteFolderRecursive(curPath);
			} else {
				fs.unlinkSync(curPath);
			}
		}

		fs.rmdirSync(path);
	}
};

describe("purge method", () => {
	const tempFolder = `${rootPath}/__tests__/test_examples/clean_svgs/temp/`;

	beforeEach(() => {
		if (fs.existsSync(tempFolder)) {
			deleteFolderRecursive(tempFolder);
		}

		expect(fs.existsSync(tempFolder)).toBeFalsy();
	});

	afterEach(() => {
		deleteFolderRecursive(tempFolder);
		expect(fs.existsSync(tempFolder)).toBeFalsy();
	});

	it("should create a new svg file without unneeded symbols", () => {
		const iconPath = `${tempFolder}icons.svg`;

		new PurgeSvg({
			content: "./__tests__/test_examples/clean_svgs/index.html",
			svgs: [
				{
					in: "./__tests__/test_examples/clean_svgs/icons.svg",
					out: tempFolder,
				},
			],
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeFalsy();
		expect(fileContent.includes("bookmark")).toBeTruthy();
	});

	it("should work with single symbol too as it is not an array by default", () => {
		const iconPath = `${tempFolder}icons-2.svg`;

		new PurgeSvg({
			content: "./__tests__/test_examples/clean_svgs/index-2.html",
			svgs: [
				{
					in: "./__tests__/test_examples/clean_svgs/icons-2.svg",
					out: tempFolder,
				},
			],
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeFalsy();
		expect(fileContent.includes("bookmark")).toBeTruthy();
	});

	it("should not remove whitelisted symbols", () => {
		const iconPath = `${tempFolder}icons.svg`;

		new PurgeSvg({
			content: "./__tests__/test_examples/clean_svgs/index.html",
			svgs: [
				{
					in: "./__tests__/test_examples/clean_svgs/icons.svg",
					out: tempFolder,
				},
			],
			whitelist: { "*": ["building"] },
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeTruthy();
		expect(fileContent.includes("bookmark")).toBeTruthy();
	});

	it("should word with symbols wrapped in defs", () => {
		const iconPath = `${tempFolder}icons.svg`;

		new PurgeSvg({
			content: "./__tests__/test_examples/defs_svgs/index.html",
			svgs: [
				{
					in: "./__tests__/test_examples/defs_svgs/icons.svg",
					out: tempFolder,
				},
			],
			whitelist: { "*": ["building"] },
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeTruthy();
		expect(fileContent.includes("bookmark")).toBeTruthy();
	});

	it("should not break with plain svg", () => {
		const iconPath = `${tempFolder}icons.svg`;

		new PurgeSvg({
			content: "./__tests__/test_examples/clean_svgs/index.html",
			svgs: [
				{
					in: "./__tests__/test_examples/clean_svgs/*.svg",
					out: tempFolder,
				},
				{
					in: "./__tests__/test_examples/single.svg",
					out: tempFolder,
				},
			],
			whitelist: {},
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeFalsy();
		expect(fileContent.includes("bookmark")).toBeTruthy();
	});
});

describe("purge and merge", () => {
	const folder = `${rootPath}/__tests__/test_examples/merge/`;
	const tempFolder = `${folder}temp/`;

	beforeEach(() => {
		if (fs.existsSync(tempFolder)) {
			deleteFolderRecursive(tempFolder);
		}

		expect(fs.existsSync(tempFolder)).toBeFalsy();
	});

	afterEach(() => {
		deleteFolderRecursive(tempFolder);
		expect(fs.existsSync(tempFolder)).toBeFalsy();
	});

	it("should purge and merge if same output specified", () => {
		const iconPath = `${tempFolder}icons.svg`;

		new PurgeSvg({
			content: `${folder}merge.html`,
			svgs: [
				{
					in: `${folder}*.svg`,
					out: iconPath,
				},
			],
			whitelist: {},
		}).purge();

		expect(fs.existsSync(iconPath)).toBeTruthy();

		let fileContent = xml2js(fs.readFileSync(iconPath, "utf8"), { compact: true });
		fileContent = JSON.stringify(fileContent);

		expect(fileContent.includes("building")).toBeFalsy();
		expect(fileContent.includes("bookmark")).toBeTruthy();

		expect(fileContent.includes("right-arrow")).toBeFalsy();
		expect(fileContent.includes("close")).toBeTruthy();
	});
});

it("preserves the paint order inside a retained symbol", () => {
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "purge-svg-"));
	const sprite = path.join(folder, "icons.svg");
	const content = path.join(folder, "index.html");
	const out = path.join(folder, "purged.svg");

	try {
		fs.writeFileSync(content, '<svg><use xlink:href="icons.svg#ordered"></use></svg>');
		fs.writeFileSync(
			sprite,
			`<svg xmlns="http://www.w3.org/2000/svg">
				<symbol id="ordered" viewBox="0 0 24 24">
					<rect id="background" width="24" height="24" fill="red"/>
					<circle id="middle" cx="12" cy="12" r="8" fill="blue"/>
					<rect id="foreground" x="8" y="8" width="8" height="8" fill="gold"/>
				</symbol>
				<symbol id="unused"/>
			</svg>`,
		);

		new PurgeSvg({ content, svgs: [{ in: sprite, out }] }).purge();

		const output = xml2js(fs.readFileSync(out, "utf8"), { compact: false });
		const [symbol] = output.elements[0].elements;
		expect(output.elements[0].elements.map((element) => element.attributes.id)).toEqual(["ordered"]);
		expect(symbol.elements.map((element) => element.attributes.id)).toEqual(["background", "middle", "foreground"]);
	} finally {
		fs.rmSync(folder, { recursive: true, force: true });
	}
});
