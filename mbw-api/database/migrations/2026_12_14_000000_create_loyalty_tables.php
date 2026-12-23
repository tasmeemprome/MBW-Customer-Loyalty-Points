<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('customers', function (Blueprint $t) {
            $t->id();
            $t->string('code')->unique();
            $t->string('name');
            $t->string('phone')->index();
            $t->string('tier')->default('Silver');
            $t->decimal('points', 14, 2)->default(0);
            $t->json('extra')->nullable();
        });
        Schema::create('transactions', function (Blueprint $t) {
            $t->id();
            $t->string('uid')->unique();
            $t->json('data');
        });
        Schema::create('settings', function (Blueprint $t) {
            $t->string('key')->primary();
            $t->longText('value');
        });
    }
    public function down(): void {
        foreach (['customers', 'transactions', 'settings'] as $n) Schema::dropIfExists($n);
    }
};
