// Keep the wire protocol separate from the model identifier.
export function snippet(model, language) {
    const { apiId, endpoint, protocol } = model;
    if (!endpoint || !apiId) throw new Error('No hosted API configured');
    const headers = { 'Content-Type': 'application/json' };
    const body = protocol === 'responses'
        ? { model: apiId, input: 'Hello!' }
        : { model: apiId, messages: [{ role: 'user', content: 'Hello!' }] };
    if (protocol === 'messages') {
        headers['x-api-key'] = '$API_KEY';
        headers['anthropic-version'] = '2023-06-01';
        body.max_tokens = 1024;
    } else headers.Authorization = 'Bearer $API_KEY';

    const json = value => JSON.stringify(value, null, 2);
    if (language === 'python') {
        return `import os
import requests

headers = ${json(headers).replace('"$API_KEY"', 'os.environ["API_KEY"]').replace('"Bearer $API_KEY"', '"Bearer " + os.environ["API_KEY"]')}
data = ${json(body)}
response = requests.post("${endpoint}", headers=headers, json=data, timeout=120)
response.raise_for_status()
print(response.json())`;
    }
    if (language === 'node') {
        return `const headers = ${json(headers).replace('"$API_KEY"', 'process.env.API_KEY').replace('"Bearer $API_KEY"', '"Bearer " + process.env.API_KEY')};
const response = await fetch("${endpoint}", {
    method: "POST",
    headers,
    body: JSON.stringify(${json(body)})
});
console.log(await response.json());`;
    }
    return [`curl "${endpoint}"`, ...Object.entries(headers).map(([k,v]) => `-H "${k}: ${v}"`),
        `-d '${json(body)}'`].join(' \\'+ '\n  ');
}
