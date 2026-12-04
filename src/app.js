const http = require('http')
const fs = require('fs')

const calcOperations = {
    add: (a, b) => a + b,
    sub: (a, b) => a - b,
    mul: (a, b) => a * b,
    div: (a, b) => a / b
}
const calcAllowedOperations = Object.keys(calcOperations)
const fsAllowedOperations = ['create', 'read']

const getSingleParam = (searchParams, key) => {
    const values = searchParams.getAll(key)

    return values.length === 1 ? values[0] : undefined
}

const parseNumber = value =>
    typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : NaN

const responseHelper = (res, status, text) => {
    res.statusCode = status
    res.end(text)
}

const handleCalc = (searchParams, res) => {
    const operation = getSingleParam(searchParams, 'operation')
    if (!calcAllowedOperations.includes(operation)) {
        return responseHelper(res, 400, 'Operation unknown')
    }
    const a = getSingleParam(searchParams, 'a')
    const b = getSingleParam(searchParams, 'b')
    const parsedA = parseNumber(a)
    const parsedB = parseNumber(b)

    if (!Number.isFinite(parsedA) || !Number.isFinite(parsedB)) {
        return responseHelper(res, 400, 'Invalid arguments')
    }

    if (operation === 'div' && parsedB === 0) {
        return responseHelper(res, 400, 'Division by zero')
    }

    const result = calcOperations[operation](parsedA, parsedB)
    return responseHelper(res, 200, String(result))
}

const handleFs = (searchParams, res) => {
    const operation = getSingleParam(searchParams, 'operation')
    if (!fsAllowedOperations.includes(operation)) {
        return responseHelper(res, 400, 'Operation unknown')
    }

    const fileName = getSingleParam(searchParams, 'filename')
    const text = getSingleParam(searchParams, 'text')

    if (
        typeof fileName !== 'string' ||
        (operation === 'create' && typeof text !== 'string')
    ) {
        return responseHelper(res, 400, 'Invalid arguments')
    }

    const fileExists = fs.existsSync(fileName)

    if (operation === 'create') {

        fs.writeFileSync(fileName, text, 'utf8')

        const status = fileExists ? 200 : 201
        const message = fileExists
            ? `${fileName} was updated`
            : `${fileName} was created`
        return responseHelper(res, status, message)
    }

    if (!fileExists) {
        return responseHelper(res, 404, 'File not found')
    }

    const content = fs.readFileSync(fileName, 'utf8')
    return responseHelper(res, 200, content)
}


const app = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html')

    if (req.method !== 'GET') {
        return responseHelper(res, 405, 'Method not allowed')
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host}`)
    const { searchParams } = parsedUrl


    if (parsedUrl.pathname === '/calc') {
        return handleCalc(searchParams, res)
    }
    if (parsedUrl.pathname === '/fs') {
        return handleFs(searchParams, res)
    }
    return responseHelper(res, 404, 'Not found')

})

module.exports = app