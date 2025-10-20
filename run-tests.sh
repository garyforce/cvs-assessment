#!/bin/bash

echo "🧪 Healthcare System - Role-Based Access Control Tests"
echo "======================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker and try again."
    exit 1
fi

print_status "Starting healthcare system services..."
docker-compose up -d

# Wait for services to be ready
print_status "Waiting for services to be ready..."
sleep 10

# Check if services are running
if ! docker-compose ps | grep -q "Up"; then
    print_error "Services failed to start. Please check docker-compose logs."
    exit 1
fi

print_success "All services are running!"

echo ""
echo "🔧 Backend API Tests"
echo "==================="

# Test 1: Admin role access
print_status "Testing admin role access..."
ADMIN_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null -X GET "http://localhost:3000/api/analytics/top-drugs?limit=5" -H "X-Role: admin")
if [ "$ADMIN_RESPONSE" = "200" ]; then
    print_success "✅ Admin role access: PASSED"
else
    print_error "❌ Admin role access: FAILED (HTTP $ADMIN_RESPONSE)"
fi

# Test 2: Physician role access
print_status "Testing physician role access..."
PHYSICIAN_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null -X GET "http://localhost:3000/api/analytics/top-drugs?physician_id=1&limit=5" -H "X-Role: physician")
if [ "$PHYSICIAN_RESPONSE" = "200" ]; then
    print_success "✅ Physician role access: PASSED"
else
    print_error "❌ Physician role access: FAILED (HTTP $PHYSICIAN_RESPONSE)"
fi

# Test 3: Patient role access
print_status "Testing patient role access..."
PATIENT_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null -X GET "http://localhost:3000/api/analytics/top-drugs?patient_id=1&limit=5" -H "X-Role: patient")
if [ "$PATIENT_RESPONSE" = "200" ]; then
    print_success "✅ Patient role access: PASSED"
else
    print_error "❌ Patient role access: FAILED (HTTP $PATIENT_RESPONSE)"
fi

# Test 4: Missing role header
print_status "Testing missing role header..."
NO_ROLE_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null -X GET "http://localhost:3000/api/analytics/top-drugs")
if [ "$NO_ROLE_RESPONSE" = "400" ]; then
    print_success "✅ Missing role header rejection: PASSED"
else
    print_error "❌ Missing role header rejection: FAILED (HTTP $NO_ROLE_RESPONSE)"
fi

# Test 5: Invalid role
print_status "Testing invalid role..."
INVALID_ROLE_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null -X GET "http://localhost:3000/api/analytics/top-drugs" -H "X-Role: invalid")
if [ "$INVALID_ROLE_RESPONSE" = "400" ]; then
    print_success "✅ Invalid role rejection: PASSED"
else
    print_error "❌ Invalid role rejection: FAILED (HTTP $INVALID_ROLE_RESPONSE)"
fi

# Test 6: Prescription creation permissions
print_status "Testing prescription creation permissions..."

# Test admin can create prescriptions
ADMIN_PRESCRIPTION=$(curl -s -w "%{http_code}" -o /dev/null -X POST "http://localhost:3000/api/prescriptions" \
  -H "Content-Type: application/json" \
  -H "X-Role: admin" \
  -d '{"patient_id":1,"physician_id":1,"drug_id":1,"quantity":1,"sig":"Test prescription"}')
if [ "$ADMIN_PRESCRIPTION" = "201" ]; then
    print_success "✅ Admin prescription creation: PASSED"
else
    print_error "❌ Admin prescription creation: FAILED (HTTP $ADMIN_PRESCRIPTION)"
fi

# Test physician can create prescriptions
PHYSICIAN_PRESCRIPTION=$(curl -s -w "%{http_code}" -o /dev/null -X POST "http://localhost:3000/api/prescriptions" \
  -H "Content-Type: application/json" \
  -H "X-Role: physician" \
  -d '{"patient_id":1,"physician_id":2,"drug_id":1,"quantity":1,"sig":"Test prescription"}')
if [ "$PHYSICIAN_PRESCRIPTION" = "201" ]; then
    print_success "✅ Physician prescription creation: PASSED"
else
    print_error "❌ Physician prescription creation: FAILED (HTTP $PHYSICIAN_PRESCRIPTION)"
fi

# Test patient cannot create prescriptions
PATIENT_PRESCRIPTION=$(curl -s -w "%{http_code}" -o /dev/null -X POST "http://localhost:3000/api/prescriptions" \
  -H "Content-Type: application/json" \
  -H "X-Role: patient" \
  -d '{"patient_id":1,"physician_id":1,"drug_id":1,"quantity":1,"sig":"Test prescription"}')
if [ "$PATIENT_PRESCRIPTION" = "403" ]; then
    print_success "✅ Patient prescription creation blocked: PASSED"
else
    print_error "❌ Patient prescription creation blocked: FAILED (HTTP $PATIENT_PRESCRIPTION)"
fi

echo ""
echo "🎨 Frontend Tests"
echo "================="

# Test frontend accessibility
print_status "Testing frontend accessibility..."
FRONTEND_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null http://localhost:3000)
if [ "$FRONTEND_RESPONSE" = "200" ]; then
    print_success "✅ Frontend accessibility: PASSED"
else
    print_error "❌ Frontend accessibility: FAILED (HTTP $FRONTEND_RESPONSE)"
fi

echo ""
echo "📊 Test Summary"
echo "==============="

# Count passed tests
TOTAL_TESTS=8
PASSED_TESTS=0

if [ "$ADMIN_RESPONSE" = "200" ]; then ((PASSED_TESTS++)); fi
if [ "$PHYSICIAN_RESPONSE" = "200" ]; then ((PASSED_TESTS++)); fi
if [ "$PATIENT_RESPONSE" = "200" ]; then ((PASSED_TESTS++)); fi
if [ "$NO_ROLE_RESPONSE" = "400" ]; then ((PASSED_TESTS++)); fi
if [ "$INVALID_ROLE_RESPONSE" = "400" ]; then ((PASSED_TESTS++)); fi
if [ "$ADMIN_PRESCRIPTION" = "201" ]; then ((PASSED_TESTS++)); fi
if [ "$PHYSICIAN_PRESCRIPTION" = "201" ]; then ((PASSED_TESTS++)); fi
if [ "$PATIENT_PRESCRIPTION" = "403" ]; then ((PASSED_TESTS++)); fi

echo "Tests Passed: $PASSED_TESTS/$TOTAL_TESTS"

if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    print_success "🎉 All tests passed! Role-based access control is working correctly."
else
    print_warning "⚠️  Some tests failed. Please check the output above for details."
fi

echo ""
echo "🔍 Manual Testing Instructions"
echo "=============================="
echo "1. Open http://localhost:3000 in your browser"
echo "2. Test login with different roles:"
echo "   - Admin: Role=admin, ID=1"
echo "   - Physician: Role=physician, ID=1-3"
echo "   - Patient: Role=patient, ID=1-5"
echo "3. Verify role-specific features and restrictions"
echo "4. Test analytics filters and prescription creation"

echo ""
print_status "Test run completed!"