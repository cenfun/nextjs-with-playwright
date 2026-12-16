import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addCoverageReport } from 'monocart-reporter';
import { CDPClient } from 'monocart-coverage-reports';

const globalTeardown = async (config) => {
    console.log('globalTeardown ...');

    // [WebServer] the --inspect option was detected, the Next.js router server should be inspected at port 9230.
    const client = await CDPClient({
        port: 9230
    });

    let dir;
    try {
        dir = await client.writeCoverage();
    } finally {
        await client.close();
    }

    if (!dir || !fs.existsSync(dir)) {
        throw new Error('Server coverage directory not found');
    }

    const files = fs.readdirSync(dir);
    for (const filename of files) {
        const content = fs.readFileSync(path.resolve(dir, filename)).toString('utf-8');
        const json = JSON.parse(content);
        let coverageList = json.result;

        // filter node internal files
        coverageList = coverageList.filter((entry) => entry.url && entry.url.startsWith('file:'));

        coverageList = coverageList.filter((entry) => (/\/\.next\/(?:dev\/)?server\/(?:app|chunks)\//).test(entry.url));

        coverageList = coverageList.filter((entry) => !entry.url.includes('manifest.js'));

        if (!coverageList.length) {
            continue;
        }

        // console.log(coverageList.map((entry) => entry.url));

        // attached source content
        coverageList.forEach((entry) => {
            const filePath = fileURLToPath(entry.url);
            if (fs.existsSync(filePath)) {
                entry.source = fs.readFileSync(filePath).toString('utf8');
            } else {
                console.warn('Coverage source file not found:', filePath);
            }
        });

        // there is no test info on teardown, just mock one with required config
        const mockTestInfo = {
            config
        };
        await addCoverageReport(coverageList, mockTestInfo);
    }

};

export default globalTeardown;
