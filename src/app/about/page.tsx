import Link from 'next/link';

import { request } from './actions';

// This Server Component runs in Node.js even when navigation starts in the browser.
export default async function Page() {

    // The report attributes this call to server-side coverage, not Chromium coverage.
    const data = await request({
        id: 1
    });

    return (
        <div>
            <h1>About</h1>
            <Link href="/">Home</Link>
            <p>
                Page About
            </p>
            <div>{ data }</div>
        </div>
    );
}
