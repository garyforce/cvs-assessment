#!/bin/bash

# Healthcare System Development Script

echo "🏥 Healthcare System Development Setup"
echo "======================================"

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

echo "✅ Docker is running"

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose and try again."
    exit 1
fi

echo "✅ docker-compose is available"

# Start the services
echo "🚀 Starting healthcare system services..."
docker-compose up --build -d

echo ""
echo "🎉 Healthcare System is now running!"
echo ""
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8080"
echo "🗄️  Database: localhost:5432"
echo ""
echo "👤 Demo Users:"
echo "   Admin: Role=admin, ID=1"
echo "   Physicians: Role=physician, IDs=1-3"
echo "   Patients: Role=patient, IDs=1-4"
echo ""
echo "📊 To view logs: docker-compose logs -f"
echo "🛑 To stop: docker-compose down"
echo ""
echo "Happy coding! 🚀"