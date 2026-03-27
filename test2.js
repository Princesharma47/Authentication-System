import http from 'http';

async function test() {
    // Register
    const payload = JSON.stringify({ username: "testrunner3", email: "runner3@test.com", password: "123" });
    const req = http.request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload)
        }
    }, res => {
        let data = '';
        res.on('data', c => data+=c);
        res.on('end', () => {
            console.log("Register output:", data);
            console.log("Set-Cookie Header:", res.headers['set-cookie']);
            
            if(!res.headers['set-cookie']) {
                console.log("No cookie set!");
                return;
            }

            const cookie = res.headers['set-cookie'][0].split(';')[0];
            console.log("Cookie string:", cookie);
            // Refresh
            const refReq = http.request({
                hostname: 'localhost',
                port: 3000,
                path: '/api/auth/refresh-token',
                method: 'GET',
                headers: {
                    'Cookie': cookie
                }
            }, refRes => {
                let refData = '';
                refRes.on('data', c => refData+=c);
                refRes.on('end', () => {
                    console.log("Refresh output:", refData);
                    console.log("Refresh Headers:", refRes.headers);
                });
            });
            refReq.end();
        });
    });
    req.write(payload);
    req.end();
}
test();
