<?php
namespace Database\Seeders;
use App\Support\CustomerCsv;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder {
    public function run(): void {
        CustomerCsv::import(database_path('data/customers.csv'));
        $this->call(UserSeeder::class);
    }
}
