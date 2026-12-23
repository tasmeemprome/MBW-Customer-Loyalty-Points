<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserSeeder extends Seeder {
    // Password comes from SEED_USER_PASSWORD in .env, or a random one is generated and printed once.
    public function run(): void {
        $password = env('SEED_USER_PASSWORD') ?: Str::random(12);
        $rows = [
            [1, 'Demo Admin', '@admin', 'admin@example.com', 'Admin'],
            [2, 'Demo Advisor', '@advisor', 'advisor@example.com', 'Service Advisor'],
            [3, 'Demo Auditor', '@auditor', 'auditor@example.com', 'Auditor'],
        ];
        $users = array_map(fn ($u) => [
            'id' => $u[0], 'name' => $u[1], 'username' => $u[2], 'email' => $u[3],
            'role' => $u[4], 'status' => 'Active', 'password' => Hash::make($password),
        ], $rows);
        $added = DB::table('settings')->insertOrIgnore(['key' => 'mbw-system-users', 'value' => json_encode($users)]);
        if ($added) {
            $this->command->warn("Users @admin, @advisor, @auditor created. Password: $password (change it after login)");
        }
    }
}
