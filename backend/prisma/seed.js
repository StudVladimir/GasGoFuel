const { PrismaClient } = require('../generated/prisma/client')
const { faker } = require('@faker-js/faker')

const prisma = new PrismaClient()

// --- Geometry helpers ---
function randomGeometryPoint() {
    // Around Mikkeli, Finland
    const lon = 27.2 + Math.random() * 0.2  // 27.2–27.4
    const lat = 61.6 + Math.random() * 0.2  // 61.6–61.8
    return `POINT(${lon.toFixed(5)} ${lat.toFixed(5)})`
  }
  
  function randomLineString() {
    const p1 = randomGeometryPoint().replace('POINT', '').replace(/[()]/g, '')
    const p2 = randomGeometryPoint().replace('POINT', '').replace(/[()]/g, '')
    return `LINESTRING(${p1}, ${p2})`
  }
  
  // --- Main seeding logic ---
  async function main() {
    console.log('🌱 Seeding mock data around Mikkeli, Finland...')
  
    // USERS
    const users = []
    for (let i = 0; i < 10; i++) {
      users.push(await prisma.users.create({
        data: {
          email: faker.internet.email(),
          password: faker.internet.password(),
          firstname: faker.person.firstName(),
          lastname: faker.person.lastName(),
        },
      }))
    }
  
    // VEHICLES
    const engineTypes = ['I4', 'V6', 'Hybrid']
    const fuelTypes = ['Petrol', 'Diesel']
    const vehicles = []
    for (const user of users) {
      const count = faker.number.int({ min: 1, max: 3 })
      for (let i = 0; i < count; i++) {
        vehicles.push(await prisma.vehicle.create({
          data: {
            user_id: user.id,
            engine_type: faker.helpers.arrayElement(engineTypes),
            fuel_type: faker.helpers.arrayElement(fuelTypes),
            model: faker.vehicle.model(),
            efficiency_l_per_100km: faker.number.float({ min: 5, max: 12, precision: 0.1 }),
          },
        }))
      }
    }
  
    // FUEL STATIONS (raw SQL)
    const stationBrands = ['Shell', 'Neste', 'ABC', 'St1']
    const stations = []
    for (let i = 0; i < 8; i++) {
      const brand = faker.helpers.arrayElement(stationBrands)
      const name = faker.company.name()
      const location = randomGeometryPoint()
      const placeId = faker.string.uuid()
      const country = 'Finland'
  
      const [station] = await prisma.$queryRawUnsafe(`
        INSERT INTO fuel_station (google_place_id, brand, name, location, country)
        VALUES ($1, $2, $3, ST_GeomFromText($4, 4326), $5)
        RETURNING id;
      `, placeId, brand, name, location, country)
      stations.push(station)
    }
  
    // FUEL PRICES (normal ORM)
    for (const station of stations) {
      const price = faker.number.float({ min: 1.85, max: 2.20, precision: 0.01 })
      await prisma.fuel_price.create({
        data: {
          station_id: station.id,
          price_per_litre: price,
          recorded_at: faker.date.recent({ days: 5 }),
        },
      })
    }
  
    // TRIPS
    const statuses = ['PENDING', 'CALCULATED', 'COMPLETED']
    for (let i = 0; i < 50; i++) {
      const user = faker.helpers.arrayElement(users)
      const vehicle = faker.helpers.arrayElement(vehicles)
      const origin = randomGeometryPoint()
      const destination = randomGeometryPoint()
      const status = faker.helpers.arrayElement(statuses)
  
      // trip_request (raw SQL)
      const [trip] = await prisma.$queryRawUnsafe(`
        INSERT INTO trip_request (user_id, vehicle_id, origin, destination, created_at, status)
        VALUES ($1, $2, ST_GeomFromText($3, 4326), ST_GeomFromText($4, 4326), NOW(), $5::"TripStatus")
        RETURNING id;
      `, user.id, vehicle.id, origin, destination, status)
  
      // trip_plan (raw SQL)
      const distanceKm = faker.number.float({ min: 5, max: 150, precision: 0.1 })
      const totalCost = distanceKm *
        faker.number.float({ min: 1.9, max: 2.1, precision: 0.01 }) *
        faker.number.float({ min: 6, max: 10, precision: 0.1 })
      const routeGeom = randomLineString()
  
      const [plan] = await prisma.$queryRawUnsafe(`
        INSERT INTO trip_plan (trip_request_id, total_cost, total_distance_km, route_geometry)
        VALUES ($1, $2, $3, ST_GeomFromText($4, 4326))
        RETURNING id;
      `, trip.id, totalCost, distanceKm, routeGeom)
  
      // trip_refuel (ORM)
      const refuelCount = faker.number.int({ min: 1, max: 2 })
      for (let r = 0; r < refuelCount; r++) {
        const station = faker.helpers.arrayElement(stations)
        const litres = faker.number.float({ min: 10, max: 40, precision: 0.1 })
        const priceRec = await prisma.fuel_price.findFirst({ where: { station_id: station.id } })
        const refuelCost = litres * (priceRec?.price_per_litre ?? 2.0)
        await prisma.trip_refuel.create({
          data: {
            trip_plan_id: plan.id,
            station_id: station.id,
            order_index: r + 1,
            litres,
            cost: refuelCost,
          },
        })
      }
    }
  
    console.log('✅ Mock data generated successfully for Mikkeli region.')
  }
  
  // Execute
  main()
    .then(async () => await prisma.$disconnect())
    .catch(async (e) => {
      console.error('❌ Seed error:', e)
      await prisma.$disconnect()
      process.exit(1)
    })