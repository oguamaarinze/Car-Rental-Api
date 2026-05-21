const express = require('express')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(express.json())

// ─────────────────────────────────────────
// FILE PATHS
// ─────────────────────────────────────────
const carsFile = path.join(__dirname, 'data', 'cars.json')
const customersFile = path.join(__dirname, 'data', 'customers.json')
const rentalsFile = path.join(__dirname, 'data', 'rentals.json')

// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────
const readFile = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf-8'))
const writeFile = (filePath, data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')

// ─────────────────────────────────────────
// MIDDLEWARE - Logger
// ─────────────────────────────────────────
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`)
    next()
})

// ─────────────────────────────────────────
// HOME ROUTE
// ─────────────────────────────────────────
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to the Car Rental API',
        endpoints: {
            cars: '/cars',
            customers: '/customers',
            rentals: '/rentals'
        }
    })
})

// ═════════════════════════════════════════
// CARS
// ═════════════════════════════════════════

// GET all cars
app.get('/cars', (req, res) => {
    const cars = readFile(carsFile)
    res.status(200).json({
        success: true,
        count: cars.length,
        data: cars
    })
})

// GET available cars only
app.get('/cars/available', (req, res) => {
    const cars = readFile(carsFile)
    const available = cars.filter(c => c.available === true)
    res.status(200).json({
        success: true,
        count: available.length,
        data: available
    })
})

// GET single car by id
app.get('/cars/:id', (req, res) => {
    const cars = readFile(carsFile)
    const car = cars.find(c => c.id === parseInt(req.params.id))

    if (!car) {
        return res.status(404).json({ success: false, message: 'Car not found' })
    }

    res.status(200).json({ success: true, data: car })
})

// POST add a new car
app.post('/cars', (req, res) => {
    const cars = readFile(carsFile)
    const { brand, model, year, pricePerDay, category, plateNumber, description, rating } = req.body

    if (!brand || !model || !year || !pricePerDay || !category || !plateNumber) {
        return res.status(400).json({ success: false, message: 'Brand, model, year, pricePerDay, category and plateNumber are required' })
    }

    const newCar = {
        id: cars.length + 1,
        brand,
        model,
        year,
        pricePerDay,
        category,
        available: true,
        rating: rating || 0,
        plateNumber,
        description: description || ''
    }

    cars.push(newCar)
    writeFile(carsFile, cars)

    res.status(201).json({ success: true, data: newCar })
})

// PUT update a car
app.put('/cars/:id', (req, res) => {
    const cars = readFile(carsFile)
    const index = cars.findIndex(c => c.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Car not found' })
    }

    cars[index] = { ...cars[index], ...req.body }
    writeFile(carsFile, cars)

    res.status(200).json({ success: true, data: cars[index] })
})

// DELETE a car
app.delete('/cars/:id', (req, res) => {
    const cars = readFile(carsFile)
    const index = cars.findIndex(c => c.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Car not found' })
    }

    const deleted = cars.splice(index, 1)
    writeFile(carsFile, cars)

    res.status(200).json({ success: true, message: 'Car deleted', data: deleted[0] })
})

// ═════════════════════════════════════════
// CUSTOMERS
// ═════════════════════════════════════════

// GET all customers
app.get('/customers', (req, res) => {
    const customers = readFile(customersFile)
    res.status(200).json({ success: true, count: customers.length, data: customers })
})

// POST register a new customer
app.post('/customers/register', (req, res) => {
    const customers = readFile(customersFile)
    const { name, email, password, phone, driversLicense } = req.body

    if (!name || !email || !password || !driversLicense) {
        return res.status(400).json({ success: false, message: 'Name, email, password and driversLicense are required' })
    }

    const existing = customers.find(c => c.email === email)
    if (existing) {
        return res.status(400).json({ success: false, message: 'Customer with this email already exists' })
    }

    const newCustomer = {
        id: customers.length + 1,
        name,
        email,
        password,
        phone: phone || '',
        driversLicense
    }

    customers.push(newCustomer)
    writeFile(customersFile, customers)

    res.status(201).json({ success: true, message: 'Customer registered successfully', data: newCustomer })
})

// POST login
app.post('/customers/login', (req, res) => {
    const customers = readFile(customersFile)
    const { email, password } = req.body

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' })
    }

    const customer = customers.find(c => c.email === email && c.password === password)

    if (!customer) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    res.status(200).json({ success: true, message: 'Login successful', data: customer })
})

// ═════════════════════════════════════════
// RENTALS
// ═════════════════════════════════════════

// GET all rentals
app.get('/rentals', (req, res) => {
    const rentals = readFile(rentalsFile)
    res.status(200).json({ success: true, count: rentals.length, data: rentals })
})

// POST rent a car
app.post('/rentals', (req, res) => {
    const rentals = readFile(rentalsFile)
    const cars = readFile(carsFile)
    const { customerId, carId, days } = req.body

    if (!customerId || !carId || !days) {
        return res.status(400).json({ success: false, message: 'customerId, carId and days are required' })
    }

    const car = cars.find(c => c.id === parseInt(carId))
    if (!car) {
        return res.status(404).json({ success: false, message: 'Car not found' })
    }

    if (!car.available) {
        return res.status(400).json({ success: false, message: 'Car is not available for rent' })
    }

    // Mark car as unavailable
    car.available = false
    writeFile(carsFile, cars)

    const startDate = new Date()
    const returnDate = new Date()
    returnDate.setDate(returnDate.getDate() + days)

    const newRental = {
        id: rentals.length + 1,
        customerId,
        carId,
        carName: `${car.brand} ${car.model}`,
        plateNumber: car.plateNumber,
        days,
        totalPrice: car.pricePerDay * days,
        startDate: startDate.toISOString(),
        returnDate: returnDate.toISOString(),
        status: 'active'
    }

    rentals.push(newRental)
    writeFile(rentalsFile, rentals)

    res.status(201).json({ success: true, data: newRental })
})

// GET single rental
app.get('/rentals/:id', (req, res) => {
    const rentals = readFile(rentalsFile)
    const rental = rentals.find(r => r.id === parseInt(req.params.id))

    if (!rental) {
        return res.status(404).json({ success: false, message: 'Rental not found' })
    }

    res.status(200).json({ success: true, data: rental })
})

// PUT return a car
app.put('/rentals/:id', (req, res) => {
    const rentals = readFile(rentalsFile)
    const cars = readFile(carsFile)
    const index = rentals.findIndex(r => r.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Rental not found' })
    }

    rentals[index].status = 'returned'
    writeFile(rentalsFile, rentals)

    // Mark car as available again
    const car = cars.find(c => c.id === rentals[index].carId)
    if (car) {
        car.available = true
        writeFile(carsFile, cars)
    }

    res.status(200).json({ success: true, message: 'Car returned successfully', data: rentals[index] })
})

// DELETE cancel a rental
app.delete('/rentals/:id', (req, res) => {
    const rentals = readFile(rentalsFile)
    const cars = readFile(carsFile)
    const index = rentals.findIndex(r => r.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Rental not found' })
    }

    const cancelled = rentals.splice(index, 1)[0]

    // Mark car as available again
    const car = cars.find(c => c.id === cancelled.carId)
    if (car) {
        car.available = true
        writeFile(carsFile, cars)
    }

    writeFile(rentalsFile, rentals)

    res.status(200).json({ success: true, message: 'Rental cancelled', data: cancelled })
})

// ─────────────────────────────────────────
// 404 HANDLER
// ─────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' })
})

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────
const port = 3000
app.listen(port, () => {
    console.log(`Car Rental API running on http://localhost:${port}`)
})
