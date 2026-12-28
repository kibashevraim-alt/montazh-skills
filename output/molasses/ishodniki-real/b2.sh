cd $(dirname $0); npx esbuild main2.ts --bundle --outfile=bb2.js --loader:.json=json --log-level=warning
