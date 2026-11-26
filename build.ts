import path from 'path'
import { mkdir, readdir, unlink } from 'node:fs/promises'
import { BuildOutput, BunFile } from 'bun'
import { atlasVersions } from './app/atlasVersions'

const find_scripts = (results: BuildOutput, end_marker: string): string => {
    let scripts = ""
    for (const result of results.outputs) {
        const filename = path.basename(result.path)
        if (filename.endsWith('.css')) {
            scripts += '\r\n'
            scripts += `\t<link rel="stylesheet" href="${filename}">`
        } else if (filename.endsWith('.js')) {
            scripts += '\r\n'
            scripts += `\t<script src="${filename}"></script>`
        }
    }
    scripts += '\r\n'
    scripts += end_marker
    return scripts
}

const copy = async (src: string, dst: string, callback: undefined | ((file: BunFile) => Promise<Blob | string>) = undefined) => {
    const file = Bun.file(src)
    const data = callback === undefined ? file : await callback(file)
    await Bun.write(dst, data)
}

async function copyAtlasData(output: string) {
    for (const version of atlasVersions) {
        const directory = `data/skill-trees/${version}`;
        const treeFile = `${directory}/SkillTree.json`;
        const tree: Pick<ISkillTreeV15, 'sprites'> = await Bun.file(`dist/${treeFile}`).json();
        const images = new Set<string>();
        for (const levels of Object.values(tree.sprites)) {
            for (const sheet of Object.values(levels)) {
                const filename = path.posix.basename(new URL(sheet.filename).pathname);
                if (!/^[a-z0-9-]+\.(png|jpg|webp)$/.test(filename)) throw Error('Unexpected Atlas sprite filename');
                images.add(filename);
            }
        }
        await copy(`dist/${treeFile}`, `${output}/${treeFile}`);
        for (const image of images) {
            const relative = `${directory}/assets/${image}`;
            await copy(`dist/${relative}`, `${output}/${relative}`);
        }
    }
}

async function build() {
    const check = Bun.spawnSync([process.execPath, 'node_modules/typescript/bin/tsc', '--noEmit'], {
        stdout: 'inherit', stderr: 'inherit'
    });
    if (!check.success) process.exit(check.exitCode || 1);
    const pages = process.argv.includes('--pages');
    const output = pages ? './_site' : './dist';
    if (pages) {
        // A fresh artifact contains only emitted bundles, public notices and referenced tree assets.
        await mkdir(output);
        await copyAtlasData(output);
    }
    const previousBundles = pages ? [] : (await readdir(output)).filter(name => /^index-[\w-]+\.(js|css)$/.test(name));

    const results = await Bun.build({
        entrypoints: ['./app/index.ts'],
        naming: "[dir]/[name]-[hash].[ext]",
        outdir: output,
        minify: true,
        splitting: true,
        target: 'browser'
    })

    if (!results.success) {
        console.error('❌ bun build failed:');
        console.error(results.logs.join('\n'));
        return process.exit(1);
    }

    console.log('🤖 bun build completed');

    try {
        const marker = '<!-- %SCRIPT_REPLACE_MARKER% -->'
        const scripts = find_scripts(results, `\t${marker}`)

        await copy('./favicon.ico', `${output}/favicon.ico`)
        await copy('./LICENSE.md', `${output}/LICENSE.txt`)
        await copy('./Foundation-LICENSE.txt', `${output}/Foundation-LICENSE.txt`)
        await copy('./Dependency-notices.txt', `${output}/Dependency-notices.txt`)
        await copy('./app/credits.html', `${output}/credits.html`)
        await copy('./app/index.html', `${output}/index.html`, async (file) => {
            const text = await file.text()
            return text.replace(marker, scripts)
        })
        console.log('📁 static files copied');
    } catch (error) {
        console.error('❌ static files copy failed', error);
        return process.exit(1);
    }

    const emitted = new Set(results.outputs.map(file => path.basename(file.path)));
    for (const previous of previousBundles) {
        if (!emitted.has(previous)) await unlink(path.join(output, previous));
    }
    console.log('✅ build succeeded');
}

await build();
