"""
ElevateIQ — Synthetic Training Data Generator
Generates 6 months of realistic elevator sensor data with labeled failures.
Used to train the Random Forest failure prediction model.
"""

import pandas as pd
import numpy as np
import os

np.random.seed(42)

ELEVATORS = 100
DAYS = 180  # 6 months

buildings = [
    'Prestige Tower', 'DLF Cybercity', 'RMZ Infinity', 'Embassy TechVillage',
    'Olympia Tech Park', 'Ascendas IT Park', 'Global Infocity', 'Tidel Park',
    'SP Infocity', 'Prince Info Park', 'Chettinad Tech Park', 'Elnet Software City',
    'Sathyabama Tech Hub', 'SIPCOT IT Park', 'MEPZ Tech Zone', 'Anna Nagar Tower',
    'T. Nagar Business Park', 'Adyar Plaza', 'Mylapore Heights', 'Velachery Hub'
]

records = []

for elev_id in range(1, ELEVATORS + 1):
    age = np.random.uniform(0, 15)  # elevator age in years
    building = buildings[elev_id % len(buildings)]
    base_temp = 55 + age * 1.2
    base_vib = 0.04 + age * 0.008
    base_brake = min(0.95, age * 0.05)

    # Running health tracker across days
    health = max(40, 100 - age * 3 - np.random.uniform(0, 10))
    degradation_speed = np.random.uniform(0.01, 0.05)  # how fast this elevator degrades

    for day in range(DAYS):
        # Peak hours add load
        is_weekday = (day % 7) < 5
        trips = int(np.random.normal(250 if is_weekday else 120, 50))
        trips = max(10, trips)

        door_cycles = int(trips * np.random.uniform(1.5, 2.5))

        # Temperature affected by trips and age
        temp = base_temp + (trips / 300) * 15 + np.random.normal(0, 3)
        temp = max(50, min(110, temp))

        # Vibration drifts upward slowly
        vib = base_vib + (day / DAYS) * 0.2 + np.random.normal(0, 0.01)
        vib = max(0.01, min(0.60, vib))

        # Brake wear increases over time
        brake = base_brake + (day / DAYS) * 0.4 + np.random.normal(0, 0.01)
        brake = max(0.0, min(1.0, brake))

        # Load
        load = np.random.uniform(100, 700 if is_weekday else 400)

        # Health degrades slowly unless maintained
        health = health - degradation_speed + np.random.normal(0, 0.3)
        health = max(10, min(100, health))

        # Fault codes (random)
        num_faults = np.random.choice([0, 0, 0, 1, 1, 2], p=[0.65, 0.15, 0.08, 0.07, 0.04, 0.01])

        # FAILURE LABEL — True if conditions are dangerous
        failure = int(
            temp > 88 or
            vib > 0.40 or
            brake > 0.75 or
            health < 35 or
            (temp > 80 and vib > 0.30) or
            (brake > 0.60 and num_faults >= 2)
        )

        records.append({
            'elevator_id': f'EL{str(elev_id).zfill(3)}',
            'age_years': round(age, 1),
            'day': day,
            'motor_temperature': round(temp, 2),
            'vibration_level': round(vib, 4),
            'brake_pad_wear': round(brake, 4),
            'trips_today': trips,
            'door_cycles_today': door_cycles,
            'load_avg_kg': round(load, 1),
            'num_fault_codes': num_faults,
            'health_score': round(health, 1),
            'failed': failure
        })

df = pd.DataFrame(records)

# Balance classes — upsample failures slightly
failures = df[df['failed'] == 1]
normals = df[df['failed'] == 0].sample(n=min(len(df[df['failed']==0]), len(failures)*4), random_state=42)
df_balanced = pd.concat([normals, failures]).sample(frac=1, random_state=42).reset_index(drop=True)

os.makedirs('data', exist_ok=True)
df_balanced.to_csv('data/training_data.csv', index=False)

total = len(df_balanced)
fail_count = df_balanced['failed'].sum()
print(f"[OK] Generated {total} records | {fail_count} failures ({100*fail_count/total:.1f}%) | {total-fail_count} normal")
print(f"[OK] Saved to data/training_data.csv")
