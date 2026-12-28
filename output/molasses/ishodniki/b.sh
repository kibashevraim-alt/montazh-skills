cd $(dirname $0); npx esbuild main.ts --bundle --outfile=b.js --loader:.json=json --log-level=warning
