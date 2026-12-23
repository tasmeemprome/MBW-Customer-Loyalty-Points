<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('transactions', function (Blueprint $t) {
            $t->date('date')->nullable()->index();
            $t->decimal('points', 14, 2)->default(0)->index();
            $t->text('search')->nullable();
        });
        DB::table('transactions')->orderBy('id')->chunkById(500, function ($rows) {
            foreach ($rows as $row) {
                $d = json_decode($row->data, true);
                DB::table('transactions')->where('id', $row->id)->update([
                    'date' => $d['date'] ?? null, 'points' => $d['points'] ?? 0,
                    'search' => implode(' ', [$d['id'] ?? '', $d['customer'] ?? '', $d['description'] ?? '', $d['date'] ?? '']),
                ]);
            }
        });
    }
    public function down(): void {
        Schema::table('transactions', fn (Blueprint $t) => $t->dropColumn(['date', 'points', 'search']));
    }
};
